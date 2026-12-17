import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import type { User } from '@/payload-types'

export async function POST(req: NextRequest) {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: req.headers })
  const typedUser = user as User | null

  if (!typedUser || (typedUser.role !== 'issuer' && typedUser.role !== 'admin')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { achievementId, recipientName, recipientEmail, expirationDate } = body as {
    achievementId?: number
    recipientName?: string
    recipientEmail?: string
    expirationDate?: string
  }

  if (!achievementId || !recipientName || !recipientEmail) {
    return NextResponse.json({ error: 'achievementId, recipientName and recipientEmail are required' }, { status: 400 })
  }

  // Verify the achievement belongs to the user's issuer profile
  const achievement = await payload.findByID({ collection: 'achievements', id: achievementId, depth: 0 })
  if (!achievement) return NextResponse.json({ error: 'Achievement not found' }, { status: 404 })

  // Find the issuer profile linked to this user
  const issuerResult = await payload.find({
    collection: 'profiles',
    where: { and: [{ 'user': { equals: typedUser.id } }, { isIssuer: { equals: true } }] },
    limit: 1,
    depth: 0,
  })
  const issuerProfile = issuerResult.docs[0]
  if (!issuerProfile) {
    return NextResponse.json({ error: 'No issuer profile linked to your account. Ask an admin to set one up.' }, { status: 403 })
  }

  // Find or create recipient profile by email
  const recipientResult = await payload.find({
    collection: 'profiles',
    where: { email: { equals: recipientEmail } },
    limit: 1,
    depth: 0,
  })
  const recipientProfile = recipientResult.docs[0] ?? await payload.create({
    collection: 'profiles',
    data: { name: recipientName as string, email: recipientEmail as string, isRecipient: true, isIssuer: false },
  })

  // Create the credential (name auto-populated in beforeChange from achievement)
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
      ...(expirationDate ? { expirationDate } : {}),
    },
  })

  return NextResponse.json({ credential }, { status: 201 })
}
