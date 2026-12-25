import React from 'react'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { requireAuth } from '@/lib/auth-utils'
import { OneTimeForm } from '@/components/dashboard/OneTimeForm'

export const metadata = { title: 'One-time credential — Alacrity OpenBadges' }

export default async function EditOneTimePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ done?: string }>
}) {
  const user = await requireAuth()
  const { id } = await params
  const { done } = await searchParams
  if ((user.role !== 'admin' && user.role !== 'issuer') || !/^\d{1,9}$/.test(id)) notFound()

  const payload = await getPayload({ config })
  const { docs: entries } = await payload.find({
    collection: 'one-time-credentials',
    // Issuers may open only what they can also edit.
    where: {
      and: [{ id: { equals: Number(id) } }, ...(user.role === 'admin' ? [] : [{ 'issuer.user': { equals: user.id } }])],
    },
    limit: 1,
    depth: 0,
  })
  const entry = entries[0]
  if (!entry) notFound()

  const { docs: credentials } = await payload.find({
    collection: 'credentials',
    where: { oneTime: { equals: entry.id } },
    limit: 1,
    depth: 0,
  })
  const credential = credentials[0]
  const revoked = credential?.revoked === true

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <a href="/dashboard/credentials" className="btn btn-ghost btn-xs mb-4">← Credentials</a>
          <h1 className="text-2xl font-bold">{entry.recipientName}</h1>
          {!revoked && (
            <p className="text-base-content/60 mt-1">
              Changes are signed under the same link. No new email is sent.
            </p>
          )}
        </div>
        {credential?.uid && (
          <a href={`/credentials/${credential.uid}`} className="btn btn-outline btn-sm">View certificate</a>
        )}
      </div>

      {revoked ? (
        <div className="alert alert-warning"><span>This credential was revoked, so it can no longer be edited.</span></div>
      ) : done === 'issued' ? (
        <div role="status" className={`alert ${credential?.emailSent ? 'alert-success' : 'alert-warning'}`}>
          <span>
            {credential?.emailSent
              ? `Issued and sent to ${entry.recipientEmail}.`
              : 'Issued, but the email has not been sent. You can resend it from the credentials list.'}
          </span>
        </div>
      ) : done === 'saved' ? (
        <div role="status" className="alert alert-success"><span>Saved and signed again.</span></div>
      ) : null}

      <OneTimeForm
        entryId={entry.id}
        readOnly={revoked}
        issuers={[]}
        initial={{
          recipientName: entry.recipientName,
          recipientEmail: entry.recipientEmail,
          name: entry.name,
          description: entry.description,
          narrative: entry.criteria.narrative,
          template: entry.template,
          achievementType: entry.achievementType,
          expirationDate: entry.expirationDate?.slice(0, 10) ?? '',
        }}
      />
    </div>
  )
}
