import React from 'react'
import { getPayload } from 'payload'
import config from '@payload-config'
import { requireAuth } from '@/lib/auth-utils'
import type { Profile } from '@/payload-types'

export const metadata = { title: 'Users — Alacrity OpenBadges' }

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const user = await requireAuth()
  if (user.role !== 'admin') {
    return (
      <div className="max-w-xl">
        <div className="alert alert-error"><span>Admin access required.</span></div>
      </div>
    )
  }

  const sp = await searchParams
  const q = sp.q?.trim() ?? ''
  const payload = await getPayload({ config })

  const profileResult = await payload.find({
    collection: 'profiles',
    where: q ? {
      or: [
        { name: { contains: q } },
        { email: { contains: q } },
      ],
    } : {},
    sort: 'name',
    limit: 200,
    depth: 0,
  })
  const profiles = profileResult.docs as Profile[]

  // Fetch credential counts per profile (as recipient)
  const counts: Record<number, number> = {}
  await Promise.all(
    profiles.map(async p => {
      const r = await payload.find({ collection: 'credentials', where: { recipient: { equals: p.id } }, limit: 0 })
      counts[p.id] = r.totalDocs
    })
  )

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Users</h1>
          <p className="text-base-content/60 mt-1">{profileResult.totalDocs} profiles</p>
        </div>
      </div>

      {/* Search */}
      <form method="GET" className="flex gap-2">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search by name or email…"
          className="input input-bordered input-sm flex-1"
        />
        <button type="submit" className="btn btn-primary btn-sm">Search</button>
        {q && <a href="/dashboard/users" className="btn btn-ghost btn-sm">Clear</a>}
      </form>

      {/* Table */}
      <div className="overflow-x-auto rounded-box border border-base-300 bg-base-100">
        <table className="table table-sm w-full">
          <thead>
            <tr className="bg-base-200 text-base-content/70">
              <th>Name</th>
              <th>Email</th>
              <th>Type</th>
              <th className="text-right">Credentials received</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {profiles.length === 0 && (
              <tr><td colSpan={5} className="text-center py-12 text-base-content/40">No profiles found</td></tr>
            )}
            {profiles.map(p => (
              <tr key={p.id} className="hover">
                <td className="font-medium">{p.name}</td>
                <td className="text-base-content/70">{p.email}</td>
                <td>
                  <div className="flex gap-1 flex-wrap">
                    {p.isIssuer && <span className="badge badge-primary badge-sm">Issuer</span>}
                    {p.isRecipient && <span className="badge badge-ghost badge-sm">Recipient</span>}
                  </div>
                </td>
                <td className="text-right">
                  {counts[p.id] > 0 ? (
                    <a
                      href={`/dashboard/credentials?recipient=${encodeURIComponent(p.email)}`}
                      className="link link-primary font-medium"
                    >
                      {counts[p.id]}
                    </a>
                  ) : (
                    <span className="text-base-content/40">0</span>
                  )}
                </td>
                <td>
                  <div className="flex justify-end gap-1">
                    <a
                      href={`/dashboard/credentials?recipient=${encodeURIComponent(p.email)}`}
                      className="btn btn-ghost btn-xs"
                    >
                      View certs
                    </a>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
