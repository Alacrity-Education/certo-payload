import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import type { User } from '@/payload-types'

interface BulkRecipient {
  name: string
  email: string
  expirationDate?: string
}

export async function POST(req: NextRequest) {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: req.headers })
  const typedUser = user as User | null

  if (!typedUser || (typedUser.role !== 'issuer' && typedUser.role !== 'admin')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: { achievementId?: number; recipients?: BulkRecipient[] }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const { achievementId, recipients } = body
  if (!achievementId || !Array.isArray(recipients) || recipients.length === 0) {
    return NextResponse.json({ error: 'achievementId and recipients[] are required' }, { status: 400 })
  }

  const achievement = await payload.findByID({ collection: 'achievements', id: achievementId, depth: 0 })
  if (!achievement) return NextResponse.json({ error: 'Achievement not found' }, { status: 404 })

  const issuerResult = await payload.find({
    collection: 'profiles',
    where: { and: [{ user: { equals: typedUser.id } }, { isIssuer: { equals: true } }] },
    limit: 1,
    depth: 0,
  })
  const issuerProfile = issuerResult.docs[0]
  if (!issuerProfile) {
    return NextResponse.json({ error: 'No issuer profile linked to your account' }, { status: 403 })
  }

  const results: Array<{ email: string; status: 'success' | 'error'; uid?: string; error?: string }> = []

  for (const recipient of recipients) {
    if (!recipient.name?.trim() || !recipient.email?.trim()) {
      results.push({ email: recipient.email ?? '', status: 'error', error: 'name and email are required' })
      continue
    }

    try {
      const existing = await payload.find({
        collection: 'profiles',
        where: { email: { equals: recipient.email.trim() } },
        limit: 1,
        depth: 0,
      })
      const recipientProfile = existing.docs[0] ?? await payload.create({
        collection: 'profiles',
        data: { name: recipient.name.trim(), email: recipient.email.trim(), isRecipient: true, isIssuer: false },
      })

      const credential = await payload.create({
        collection: 'credentials',
        // Records the signed-in account as issuedBy (see the Credentials hooks).
        user: typedUser,
        draft: false,
        data: {
          name: achievement.name,
          issuanceDate: new Date().toISOString(),
          achievement: achievementId,
          issuer: issuerProfile.id,
          recipient: recipientProfile.id,
          ...(recipient.expirationDate ? { expirationDate: recipient.expirationDate } : {}),
        },
      })
      results.push({ email: recipient.email, status: 'success', uid: credential.uid ?? undefined })
    } catch (err: unknown) {
      results.push({ email: recipient.email, status: 'error', error: err instanceof Error ? err.message : 'Unknown error' })
    }
  }

  const succeeded = results.filter(r => r.status === 'success').length
  return NextResponse.json({ total: results.length, succeeded, failed: results.length - succeeded, results }, { status: 200 })
}
