import React from 'react'
import { getPayload } from 'payload'
import config from '@payload-config'
import { requireAuth } from '@/lib/auth-utils'
import { NewAchievementForm } from '@/components/dashboard/NewAchievementForm'

export const metadata = { title: 'New achievement — Alacrity OpenBadges' }

export default async function NewAchievementPage() {
  const user = await requireAuth()

  if (user.role !== 'issuer' && user.role !== 'admin') {
    return (
      <div className="max-w-xl">
        <h1 className="text-2xl font-bold mb-4">New achievement</h1>
        <div className="alert alert-warning"><span>Only issuers can create achievements.</span></div>
      </div>
    )
  }

  const payload = await getPayload({ config })
  const profileResult = await payload.find({
    collection: 'profiles',
    where: { and: [{ 'user': { equals: user.id } }, { isIssuer: { equals: true } }] },
    limit: 1,
    depth: 0,
  })
  const profile = profileResult.docs[0] ?? null

  if (!profile) {
    return (
      <div className="max-w-xl">
        <h1 className="text-2xl font-bold mb-4">New achievement</h1>
        <div className="alert alert-warning"><span>No issuer profile found. Ask an admin to link one.</span></div>
      </div>
    )
  }

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <a href="/dashboard/achievements" className="btn btn-ghost btn-xs mb-4">← Back</a>
        <h1 className="text-2xl font-bold">New achievement</h1>
        <p className="text-base-content/60 mt-1">Define a badge, certificate or diploma you can issue</p>
      </div>
      <NewAchievementForm issuerProfileId={profile.id} />
    </div>
  )
}
