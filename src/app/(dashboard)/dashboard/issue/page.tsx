import React from 'react'
import { getPayload } from 'payload'
import config from '@payload-config'
import { requireAuth } from '@/lib/auth-utils'
import type { Achievement } from '@/payload-types'
import { IssueCredentialForm } from '@/components/dashboard/IssueCredentialForm'
import { BulkIssueForm } from '@/components/dashboard/BulkIssueForm'

export const metadata = { title: 'Issue credential — Alacrity OpenBadges' }

export default async function IssuePage({
  searchParams,
}: {
  searchParams: Promise<{ achievement?: string; mode?: string }>
}) {
  const user = await requireAuth()
  const sp = await searchParams
  const mode = sp.mode === 'bulk' ? 'bulk' : 'single'

  if (user.role !== 'issuer' && user.role !== 'admin') {
    return (
      <div className="max-w-xl">
        <h1 className="text-2xl font-bold mb-4">Issue credential</h1>
        <div className="alert alert-warning">
          <span>Only issuers can issue credentials.</span>
        </div>
      </div>
    )
  }

  const payload = await getPayload({ config })
  const profileResult = await payload.find({
    collection: 'profiles',
    where: { and: [{ user: { equals: user.id } }, { isIssuer: { equals: true } }] },
    limit: 1,
    depth: 0,
  })
  const profile = profileResult.docs[0] ?? null

  if (!profile && user.role !== 'admin') {
    return (
      <div className="max-w-xl">
        <h1 className="text-2xl font-bold mb-4">Issue credential</h1>
        <div className="alert alert-warning">
          <span>No issuer profile found for your account. Ask an admin to link one.</span>
        </div>
      </div>
    )
  }

  const where = profile ? { issuer: { equals: profile.id } } : undefined
  const achievementResult = await payload.find({
    collection: 'achievements',
    where,
    sort: 'name',
    limit: 200,
    depth: 0,
  })
  const achievements = achievementResult.docs as Achievement[]
  const achievementOptions = achievements.map(a => ({ id: a.id, name: a.name, type: a.achievementType }))

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Issue credential</h1>
        <p className="text-base-content/60 mt-1">Award an achievement to one or many recipients</p>
      </div>

      {/* Tabs */}
      <div role="tablist" className="tabs tabs-bordered">
        <a
          role="tab"
          href="/dashboard/issue"
          className={`tab${mode === 'single' ? ' tab-active' : ''}`}
        >
          Single
        </a>
        <a
          role="tab"
          href="/dashboard/issue?mode=bulk"
          className={`tab${mode === 'bulk' ? ' tab-active' : ''}`}
        >
          Bulk CSV
        </a>
      </div>

      {achievements.length === 0 ? (
        <div className="alert alert-warning">
          <span>You have no achievements yet. <a href="/dashboard/achievements/new" className="link">Create one first</a>.</span>
        </div>
      ) : mode === 'bulk' ? (
        <BulkIssueForm achievements={achievementOptions} />
      ) : (
        <IssueCredentialForm
          achievements={achievementOptions}
          defaultAchievementId={sp.achievement ? Number(sp.achievement) : undefined}
        />
      )}
    </div>
  )
}
