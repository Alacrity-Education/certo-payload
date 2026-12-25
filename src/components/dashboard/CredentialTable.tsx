'use client'
import React, { useState, useMemo, useCallback } from 'react'

export interface CredentialRow {
  id: number
  uid: string | null
  name: string
  achievement: { id: number | 'one-time'; name: string }
  /** The one-time entry holding its text, if it is a one-time credential. */
  oneTimeId: number | null
  issuer: { id: number; name: string }
  recipient: { id: number; name: string; email: string }
  /** Email of the account that issued it; null if not recorded or not visible to this user. */
  issuedBy: string | null
  issuanceDate: string
  expirationDate: string | null
  revoked: boolean
  emailSent: boolean
}

interface Props {
  credentials: CredentialRow[]
  isIssuer: boolean
  defaultRecipientEmail?: string
}

type SortField = 'name' | 'recipient' | 'issuedBy' | 'issuanceDate' | 'status'
type StatusFilter = 'all' | 'valid' | 'revoked' | 'expired'

function getStatus(c: CredentialRow): 'valid' | 'revoked' | 'expired' {
  if (c.revoked) return 'revoked'
  if (c.expirationDate && new Date(c.expirationDate) < new Date()) return 'expired'
  return 'valid'
}

function fmt(d: string) {
  return new Date(d).toLocaleDateString(undefined, { dateStyle: 'medium' })
}

const STATUS_BADGE: Record<string, string> = {
  valid: 'badge-success',
  revoked: 'badge-error',
  expired: 'badge-warning',
}

export function CredentialTable({ credentials: initial, isIssuer, defaultRecipientEmail = '' }: Props) {
  const [rows, setRows] = useState(initial)
  const [search, setSearch] = useState(defaultRecipientEmail)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [achievementFilter, setAchievementFilter] = useState<string>('all')
  const [issuerFilter, setIssuerFilter] = useState<string>('all')
  const [sortField, setSortField] = useState<SortField>('issuanceDate')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [busy, setBusy] = useState<Record<number, string>>({})
  const [errors, setErrors] = useState<Record<number, string>>({})
  const [page, setPage] = useState(1)
  const PAGE_SIZE = 25

  const achievements = useMemo(() => {
    const map = new Map<string, string>()
    for (const c of initial) {
      map.set(String(c.achievement.id), c.achievement.id === 'one-time' ? 'One-time credentials' : c.achievement.name)
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
  }, [initial])

  const issuers = useMemo(
    () => Array.from(new Set(initial.flatMap(c => (c.issuedBy ? [c.issuedBy] : [])))).sort(),
    [initial],
  )
  const hasUnrecorded = useMemo(() => initial.some(c => !c.issuedBy), [initial])

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return rows
      .filter(c => {
        if (q && !c.name.toLowerCase().includes(q) &&
            !c.recipient.name.toLowerCase().includes(q) &&
            !c.recipient.email.toLowerCase().includes(q) &&
            !(c.issuedBy ?? '').toLowerCase().includes(q)) return false
        if (statusFilter !== 'all' && getStatus(c) !== statusFilter) return false
        if (achievementFilter !== 'all' && String(c.achievement.id) !== achievementFilter) return false
        if (issuerFilter === 'unrecorded' ? c.issuedBy : issuerFilter !== 'all' && c.issuedBy !== issuerFilter) return false
        return true
      })
      .sort((a, b) => {
        let cmp = 0
        if (sortField === 'name') cmp = a.name.localeCompare(b.name)
        else if (sortField === 'recipient') cmp = a.recipient.name.localeCompare(b.recipient.name)
        else if (sortField === 'issuedBy') cmp = (a.issuedBy ?? '').localeCompare(b.issuedBy ?? '')
        else if (sortField === 'issuanceDate') cmp = a.issuanceDate.localeCompare(b.issuanceDate)
        else if (sortField === 'status') cmp = getStatus(a).localeCompare(getStatus(b))
        return sortDir === 'asc' ? cmp : -cmp
      })
  }, [rows, search, statusFilter, achievementFilter, issuerFilter, sortField, sortDir])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function toggleSort(field: SortField) {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortField(field); setSortDir('asc') }
    setPage(1)
  }

  function toggleAll(checked: boolean) {
    setSelected(checked ? new Set(paginated.map(c => c.id)) : new Set())
  }

  function toggleRow(id: number) {
    setSelected(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })
  }

  const doRevoke = useCallback(async (id: number) => {
    setBusy(b => ({ ...b, [id]: 'revoke' }))
    setErrors(e => { const n = { ...e }; delete n[id]; return n })
    try {
      const res = await fetch(`/api/credentials/${id}/revoke`, { method: 'POST' })
      if (!res.ok) { const d = await res.json(); setErrors(e => ({ ...e, [id]: d.error ?? 'Failed' })); return }
      setRows(r => r.map(c => c.id === id ? { ...c, revoked: true } : c))
      setSelected(s => { const n = new Set(s); n.delete(id); return n })
    } catch { setErrors(e => ({ ...e, [id]: 'Network error' })) }
    finally { setBusy(b => { const n = { ...b }; delete n[id]; return n }) }
  }, [])

  const doResend = useCallback(async (id: number) => {
    setBusy(b => ({ ...b, [id]: 'resend' }))
    setErrors(e => { const n = { ...e }; delete n[id]; return n })
    try {
      const res = await fetch(`/api/credentials/${id}/resend-email`, { method: 'POST' })
      if (!res.ok) { const d = await res.json(); setErrors(e => ({ ...e, [id]: d.error ?? 'Failed' })); return }
      setRows(r => r.map(c => c.id === id ? { ...c, emailSent: true } : c))
    } catch { setErrors(e => ({ ...e, [id]: 'Network error' })) }
    finally { setBusy(b => { const n = { ...b }; delete n[id]; return n }) }
  }, [])

  async function bulkRevoke() {
    for (const id of Array.from(selected)) await doRevoke(id)
  }

  const sortIcon = (field: SortField) =>
    sortField === field ? <span className="ml-1">{sortDir === 'asc' ? '↑' : '↓'}</span> : <span className="ml-1 opacity-20">↕</span>

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap gap-3 items-end">
        <label className="form-control flex-1 min-w-48">
          <input
            type="search"
            className="input input-bordered input-sm"
            placeholder={isIssuer ? 'Search name, email, issuer…' : 'Search name, email…'}
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
          />
        </label>
        <select
          className="select select-bordered select-sm w-auto"
          value={statusFilter}
          onChange={e => { setStatusFilter(e.target.value as StatusFilter); setPage(1) }}
        >
          <option value="all">All statuses</option>
          <option value="valid">Valid</option>
          <option value="revoked">Revoked</option>
          <option value="expired">Expired</option>
        </select>
        <select
          className="select select-bordered select-sm w-auto"
          value={achievementFilter}
          onChange={e => { setAchievementFilter(e.target.value); setPage(1) }}
        >
          <option value="all">All achievements</option>
          {achievements.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        {isIssuer && (
          <select
            className="select select-bordered select-sm w-auto"
            value={issuerFilter}
            onChange={e => { setIssuerFilter(e.target.value); setPage(1) }}
          >
            <option value="all">Issued by anyone</option>
            {issuers.map(email => <option key={email} value={email}>{email}</option>)}
            {hasUnrecorded && <option value="unrecorded">Not recorded</option>}
          </select>
        )}
        {selected.size > 0 && isIssuer && (
          <button onClick={bulkRevoke} className="btn btn-error btn-sm">
            Revoke {selected.size} selected
          </button>
        )}
        <span className="text-sm text-base-content/50 ml-auto">{filtered.length} credential{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-box border border-base-300 bg-base-100">
        <table className="table table-sm w-full">
          <thead>
            <tr className="bg-base-200 text-base-content/70">
              {isIssuer && (
                <th className="w-8">
                  <input type="checkbox" className="checkbox checkbox-sm"
                    checked={paginated.length > 0 && paginated.every(c => selected.has(c.id))}
                    onChange={e => toggleAll(e.target.checked)} />
                </th>
              )}
              <th className="cursor-pointer select-none" onClick={() => toggleSort('name')}>
                Achievement {sortIcon('name')}
              </th>
              <th className="cursor-pointer select-none" onClick={() => toggleSort('recipient')}>
                Recipient {sortIcon('recipient')}
              </th>
              {isIssuer && (
                <th className="cursor-pointer select-none" onClick={() => toggleSort('issuedBy')}>
                  Issued by {sortIcon('issuedBy')}
                </th>
              )}
              <th className="cursor-pointer select-none" onClick={() => toggleSort('issuanceDate')}>
                Issued {sortIcon('issuanceDate')}
              </th>
              <th className="cursor-pointer select-none" onClick={() => toggleSort('status')}>
                Status {sortIcon('status')}
              </th>
              {isIssuer && <th>Email</th>}
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginated.length === 0 && (
              <tr><td colSpan={isIssuer ? 8 : 5} className="text-center py-12 text-base-content/40">No credentials match your filters</td></tr>
            )}
            {paginated.map(c => {
              const status = getStatus(c)
              const isBusy = !!busy[c.id]
              return (
                <React.Fragment key={c.id}>
                  <tr className="hover">
                    {isIssuer && (
                      <td><input type="checkbox" className="checkbox checkbox-sm"
                        checked={selected.has(c.id)} onChange={() => toggleRow(c.id)} /></td>
                    )}
                    <td>
                      <div className="font-medium">{c.achievement.name}</div>
                    </td>
                    <td>
                      <div className="font-medium">{c.recipient.name}</div>
                      <button
                        className="text-xs text-primary link link-hover"
                        onClick={() => { setSearch(c.recipient.email); setPage(1) }}
                      >
                        {c.recipient.email}
                      </button>
                    </td>
                    {isIssuer && (
                      <td>
                        {c.issuedBy ? (
                          <button
                            className="link link-hover text-left"
                            title={`Show credentials issued by ${c.issuedBy}`}
                            onClick={() => { setIssuerFilter(c.issuedBy!); setPage(1) }}
                          >
                            {c.issuedBy}
                          </button>
                        ) : (
                          <span className="text-base-content/40" title="Issued before the issuing account was recorded">
                            Not recorded
                          </span>
                        )}
                      </td>
                    )}
                    <td className="text-base-content/60 whitespace-nowrap">{fmt(c.issuanceDate)}</td>
                    <td><span className={`badge badge-sm ${STATUS_BADGE[status]}`}>{status}</span></td>
                    {isIssuer && (
                      <td>
                        <span className={`badge badge-xs ${c.emailSent ? 'badge-ghost' : 'badge-warning'}`}>
                          {c.emailSent ? 'Sent' : 'Pending'}
                        </span>
                      </td>
                    )}
                    <td>
                      <div className="flex justify-end gap-1">
                        {c.uid && <a href={`/credentials/${c.uid}`} className="btn btn-ghost btn-xs">View</a>}
                        {isIssuer && c.oneTimeId && !c.revoked && (
                          <a href={`/dashboard/one-time/${c.oneTimeId}`} className="btn btn-ghost btn-xs">Edit</a>
                        )}
                        {isIssuer && !c.revoked && (
                          <button onClick={() => doRevoke(c.id)} className="btn btn-ghost btn-xs text-error" disabled={isBusy}>
                            {busy[c.id] === 'revoke' ? <span className="loading loading-spinner loading-xs" /> : 'Revoke'}
                          </button>
                        )}
                        {isIssuer && (
                          <button onClick={() => doResend(c.id)} className="btn btn-ghost btn-xs" disabled={isBusy}>
                            {busy[c.id] === 'resend' ? <span className="loading loading-spinner loading-xs" /> : 'Resend'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  {errors[c.id] && (
                    <tr><td colSpan={isIssuer ? 8 : 5} className="pt-0 pb-1">
                      <span className="text-error text-xs pl-4">{errors[c.id]}</span>
                    </td></tr>
                  )}
                </React.Fragment>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-1">
          <button className="btn btn-sm btn-ghost" disabled={page === 1} onClick={() => setPage(p => p - 1)}>«</button>
          {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
            const p = totalPages <= 7 ? i + 1 : page <= 4 ? i + 1 : page >= totalPages - 3 ? totalPages - 6 + i : page - 3 + i
            return (
              <button key={p} onClick={() => setPage(p)}
                className={`btn btn-sm ${p === page ? 'btn-primary' : 'btn-ghost'}`}>{p}</button>
            )
          })}
          <button className="btn btn-sm btn-ghost" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>»</button>
        </div>
      )}
    </div>
  )
}
