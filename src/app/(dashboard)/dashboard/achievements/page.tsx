import React from 'react'
import { getPayload } from 'payload'
import config from '@payload-config'
import { requireAuth } from '@/lib/auth-utils'
import type { Achievement, Media } from '@/payload-types'

export const metadata = { title: 'Achievements — Alacrity OpenBadges' }

const PUBLIC_URL = process.env.PUBLIC_URL || 'http://localhost:3000'

function mediaUrl(field: unknown): string | null {
  if (!field) return null
  const m = field as Media
  if (!m.url) return null
  return m.url.startsWith('http') ? m.url : PUBLIC_URL + m.url
}

export default async function AchievementsPage() {
  const user = await requireAuth()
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
      <div className="max-w-2xl">
        <h1 className="text-2xl font-bold mb-4">Achievements</h1>
        <div className="alert alert-warning">
          <span>You need an issuer profile to manage achievements. Contact an admin.</span>
        </div>
      </div>
    )
  }

  const result = await payload.find({
    collection: 'achievements',
    where: { 'issuer': { equals: profile.id } },
    sort: '-createdAt',
    limit: 100,
    depth: 1,
  })
  const achievements = result.docs as Achievement[]

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Achievements</h1>
          <p className="text-base-content/60 mt-1">{achievements.length} total</p>
        </div>
        <a href="/dashboard/achievements/new" className="btn btn-primary btn-sm">+ New achievement</a>
      </div>

      {achievements.length === 0 ? (
        <div className="text-center py-20 text-base-content/40">
          <p className="text-4xl mb-4">🎖️</p>
          <p className="text-lg">No achievements yet</p>
          <a href="/dashboard/achievements/new" className="btn btn-primary btn-sm mt-4">Create your first achievement</a>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {achievements.map(a => {
            const imgUrl = mediaUrl(a.image)
            return (
              <div key={a.id} className="card card-bordered bg-base-100 hover:shadow-md transition-shadow">
                <div className="card-body gap-3">
                  <div className="flex items-start gap-3">
                    {imgUrl ? (
                      <div className="w-12 h-12 rounded-xl overflow-hidden border border-base-200 flex-shrink-0 bg-base-200">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={imgUrl} alt={a.name} className="w-full h-full object-contain p-1" />
                      </div>
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-2xl flex-shrink-0">🏅</div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold truncate">{a.name}</h3>
                      <span className="badge badge-outline badge-sm mt-1">{a.achievementType}</span>
                    </div>
                  </div>
                  <p className="text-sm text-base-content/60 line-clamp-2">{a.description}</p>
                  <div className="card-actions justify-end pt-1">
                    <a href={`/dashboard/achievements/${a.id}/print`} className="btn btn-ghost btn-xs">
                      Edit template
                    </a>
                    <a href={`/dashboard/issue?achievement=${a.id}`} className="btn btn-primary btn-xs">
                      Issue
                    </a>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
