import React from 'react'
import { getPayload } from 'payload'
import config from '@payload-config'
import { credentialContent, credentialRecipientName } from '@/lib/credentials/content'
import { requireAuth } from '@/lib/auth-utils'
import type { Profile, Credential, User } from '@/payload-types'
import type { Where } from 'payload'
import { CredentialTable, type CredentialRow } from '@/components/dashboard/CredentialTable'

export const metadata = { title: 'Credentials — Alacrity OpenBadges' }

export default async function CredentialsPage({
  searchParams,
}: {
  searchParams: Promise<{ recipient?: string }>
}) {
  const user = await requireAuth()
  const sp = await searchParams
  const payload = await getPayload({ config })

  const profileResult = await payload.find({
    collection: 'profiles',
    where: { user: { equals: user.id } },
    limit: 1,
    depth: 0,
  })
  const profile = profileResult.docs[0] ?? null
  const isIssuer = user.role === 'admin' || profile?.isIssuer === true

  let credentials: Credential[] = []
  if (profile || user.role === 'admin') {
    let where: Where = {}
    if (user.role === 'admin') {
      where = {}
    } else if (isIssuer) {
      where = { issuer: { equals: profile!.id } }
    } else {
      where = { recipient: { equals: profile!.id } }
    }

    const result = await payload.find({
      collection: 'credentials',
      where,
      sort: '-createdAt',
      limit: 500,
      depth: 2,
    })
    credentials = result.docs as Credential[]
  }

  const rows: CredentialRow[] = credentials.map(c => {
    const achievement = credentialContent(c)
    const issuer = c.issuer as Profile
    const recipient = c.recipient as Profile
    const issuedBy = c.issuedBy as User | null | undefined
    return {
      id: c.id,
      uid: c.uid ?? null,
      name: c.name,
      // One-time credentials share one entry in the achievement filter.
      achievement: { id: c.oneTime ? 'one-time' : (achievement?.id ?? 0), name: achievement?.name ?? c.name },
      issuer: { id: issuer.id, name: issuer.name },
      recipient: { id: recipient.id, name: credentialRecipientName(c) ?? recipient.name, email: recipient.email },
      // Only staff see who issued what.
      issuedBy: isIssuer && issuedBy && typeof issuedBy === 'object' ? issuedBy.email : null,
      issuanceDate: c.issuanceDate,
      expirationDate: c.expirationDate ?? null,
      revoked: c.revoked ?? false,
      emailSent: c.emailSent ?? false,
    }
  })

  return (
    <div className="max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Credentials</h1>
          <p className="text-base-content/60 mt-1">{rows.length} total</p>
        </div>
        {isIssuer && (
          <div className="flex gap-2">
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- the admin panel has its own root layout */}
            <a href="/admin/collections/one-time-credentials/create" className="btn btn-outline btn-sm">One-time</a>
            <a href="/dashboard/issue/bulk" className="btn btn-outline btn-sm">Bulk issue</a>
            <a href="/dashboard/issue" className="btn btn-primary btn-sm">+ Issue new</a>
          </div>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="text-center py-20 text-base-content/40">
          <p className="text-4xl mb-4">🏅</p>
          <p className="text-lg">No credentials yet</p>
          {isIssuer && <a href="/dashboard/issue" className="btn btn-primary btn-sm mt-4">Issue your first credential</a>}
        </div>
      ) : (
        <CredentialTable
          credentials={rows}
          isIssuer={isIssuer}
          defaultRecipientEmail={sp.recipient ?? ''}
        />
      )}
    </div>
  )
}
