import React from 'react'
import { getPayload } from 'payload'
import config from '@payload-config'
import { credentialContent } from '@/lib/credentials/content'
import { requireAuth } from '@/lib/auth-utils'
import type { Profile, Credential } from '@/payload-types'

export const metadata = { title: 'Dashboard — Alacrity OpenBadges' }

function fmt(date: string) {
  return new Date(date).toLocaleDateString(undefined, { dateStyle: 'medium' })
}

export default async function DashboardPage() {
  const user = await requireAuth()
  const payload = await getPayload({ config })

  // Find the user's linked profile(s)
  const profileResult = await payload.find({
    collection: 'profiles',
    where: { 'user': { equals: user.id } },
    limit: 1,
    depth: 0,
  })
  const profile = profileResult.docs[0] ?? null

  let stats = { issued: 0, received: 0, achievements: 0 }
  let recentCredentials: Credential[] = []

  if (profile) {
    if (profile.isIssuer) {
      const [issued, achievements] = await Promise.all([
        payload.find({ collection: 'credentials', where: { 'issuer': { equals: profile.id } }, limit: 0 }),
        payload.find({ collection: 'achievements', where: { 'issuer': { equals: profile.id } }, limit: 0 }),
      ])
      stats.issued = issued.totalDocs
      stats.achievements = achievements.totalDocs

      const recent = await payload.find({
        collection: 'credentials',
        where: { 'issuer': { equals: profile.id } },
        sort: '-createdAt',
        limit: 5,
        depth: 2,
      })
      recentCredentials = recent.docs as Credential[]
    }

    if (profile.isRecipient) {
      const received = await payload.find({
        collection: 'credentials',
        where: { 'recipient': { equals: profile.id } },
        limit: 0,
      })
      stats.received = received.totalDocs

      if (!profile.isIssuer) {
        const recent = await payload.find({
          collection: 'credentials',
          where: { 'recipient': { equals: profile.id } },
          sort: '-createdAt',
          limit: 5,
          depth: 2,
        })
        recentCredentials = recent.docs as Credential[]
      }
    }
  }

  const isIssuer = profile?.isIssuer ?? false

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Overview</h1>
        <p className="text-base-content/60 mt-1">Welcome back, {user.email}</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {isIssuer && (
          <>
            <div className="stat bg-base-100 border border-base-200 rounded-box">
              <div className="stat-title">Credentials issued</div>
              <div className="stat-value text-primary">{stats.issued}</div>
            </div>
            <div className="stat bg-base-100 border border-base-200 rounded-box">
              <div className="stat-title">Achievements</div>
              <div className="stat-value">{stats.achievements}</div>
            </div>
          </>
        )}
        {profile?.isRecipient && (
          <div className="stat bg-base-100 border border-base-200 rounded-box">
            <div className="stat-title">Credentials received</div>
            <div className="stat-value text-secondary">{stats.received}</div>
          </div>
        )}
        {!profile && (
          <div className="col-span-3 alert alert-warning">
            <span>No profile linked to your account. Ask an admin to create one.</span>
          </div>
        )}
      </div>

      {/* Recent credentials */}
      {recentCredentials.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-3">{isIssuer ? 'Recently issued' : 'Recent credentials'}</h2>
          <div className="overflow-x-auto rounded-box border border-base-200">
            <table className="table table-sm">
              <thead>
                <tr>
                  <th>Credential</th>
                  <th>{isIssuer ? 'Recipient' : 'Issuer'}</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {recentCredentials.map(c => {
                  const achievement = credentialContent(c)
                  const party = isIssuer ? (c.recipient as Profile) : (c.issuer as Profile)
                  const expired = c.expirationDate && new Date(c.expirationDate) < new Date()
                  const status = c.revoked ? 'Revoked' : expired ? 'Expired' : 'Valid'
                  const badgeCls = c.revoked ? 'badge-error' : expired ? 'badge-warning' : 'badge-success'
                  return (
                    <tr key={c.id}>
                      <td className="font-medium">{achievement?.name ?? c.name}</td>
                      <td className="text-base-content/70">{party?.name ?? '—'}</td>
                      <td className="text-base-content/70">{fmt(c.issuanceDate)}</td>
                      <td><span className={`badge badge-sm ${badgeCls}`}>{status}</span></td>
                      <td>
                        {c.uid && (
                          <a href={`/credentials/${c.uid}`} className="btn btn-ghost btn-xs">View</a>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {isIssuer && stats.issued > 5 && (
            <div className="mt-3 text-right">
              <a href="/dashboard/credentials" className="link link-primary text-sm">View all →</a>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
