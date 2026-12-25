import React from 'react'
import { getPayload } from 'payload'
import config from '@payload-config'
import { requireAuth } from '@/lib/auth-utils'
import { OneTimeForm } from '@/components/dashboard/OneTimeForm'

export const metadata = { title: 'One-time credential — Alacrity OpenBadges' }

export default async function NewOneTimePage() {
  const user = await requireAuth()
  const isAdmin = user.role === 'admin'
  const payload = await getPayload({ config })

  const { docs: own } = await payload.find({
    collection: 'profiles',
    where: { and: [{ user: { equals: user.id } }, { isIssuer: { equals: true } }] },
    limit: 1,
    depth: 0,
  })
  // Issuers always issue as their own profile; admins may choose.
  const issuers = isAdmin
    ? (await payload.find({ collection: 'profiles', where: { isIssuer: { equals: true } }, sort: 'name', limit: 200, depth: 0 })).docs
    : own
  const allowed = isAdmin || user.role === 'issuer'

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">One-time credential</h1>
        <p className="text-base-content/60 mt-1">A certificate written for one person, with its own text</p>
      </div>
      {!allowed || issuers.length === 0 ? (
        <div className="alert alert-warning">
          <span>
            {allowed ? 'No issuer profile found for your account. Ask an admin to link one.' : 'Only issuers can issue credentials.'}
          </span>
        </div>
      ) : (
        <OneTimeForm
          issuers={issuers.map(({ id, name }) => ({ id, name }))}
          defaultIssuerId={own[0]?.id ?? (issuers.length === 1 ? issuers[0].id : undefined)}
        />
      )}
    </div>
  )
}
