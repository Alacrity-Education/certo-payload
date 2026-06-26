'use client'
import React, { useState } from 'react'
import type { Profile, Achievement } from '@/payload-types'

interface CredentialRow {
  id: number
  uid: string | null
  name: string
  achievement: Achievement
  issuer: Profile
  recipient: Profile
  issuanceDate: string
  expirationDate: string | null
  revoked: boolean
  emailSent: boolean
}

interface Props {
  credentials: CredentialRow[]
  isIssuer: boolean
}

function fmt(d: string) {
  return new Date(d).toLocaleDateString(undefined, { dateStyle: 'medium' })
}

function StatusBadge({ c }: { c: CredentialRow }) {
  const expired = c.expirationDate && new Date(c.expirationDate) < new Date()
  if (c.revoked) return <span className="badge badge-error badge-sm">Revoked</span>
  if (expired) return <span className="badge badge-warning badge-sm">Expired</span>
  return <span className="badge badge-success badge-sm">Valid</span>
}

export function CredentialList({ credentials: initial, isIssuer }: Props) {
  const [rows, setRows] = useState(initial)
  const [busy, setBusy] = useState<Record<number, string>>({})
  const [errors, setErrors] = useState<Record<number, string>>({})

  async function revoke(id: number) {
    setBusy(b => ({ ...b, [id]: 'revoke' }))
    setErrors(e => { const n = { ...e }; delete n[id]; return n })
    try {
      const res = await fetch(`/api/credentials/${id}/revoke`, { method: 'POST' })
      if (!res.ok) {
        const d = await res.json()
        setErrors(e => ({ ...e, [id]: d.error ?? 'Revocation failed' }))
        return
      }
      setRows(r => r.map(c => c.id === id ? { ...c, revoked: true } : c))
    } catch {
      setErrors(e => ({ ...e, [id]: 'Network error' }))
    } finally {
      setBusy(b => { const n = { ...b }; delete n[id]; return n })
    }
  }

  async function resend(id: number) {
    setBusy(b => ({ ...b, [id]: 'resend' }))
    setErrors(e => { const n = { ...e }; delete n[id]; return n })
    try {
      const res = await fetch(`/api/credentials/${id}/resend-email`, { method: 'POST' })
      if (!res.ok) {
        const d = await res.json()
        setErrors(e => ({ ...e, [id]: d.error ?? 'Resend failed' }))
        return
      }
      setRows(r => r.map(c => c.id === id ? { ...c, emailSent: true } : c))
    } catch {
      setErrors(e => ({ ...e, [id]: 'Network error' }))
    } finally {
      setBusy(b => { const n = { ...b }; delete n[id]; return n })
    }
  }

  return (
    <div className="overflow-x-auto rounded-box border border-base-200">
      <table className="table table-sm">
        <thead>
          <tr>
            <th>Achievement</th>
            <th>{isIssuer ? 'Recipient' : 'Issuer'}</th>
            <th>Issued</th>
            <th>Status</th>
            {isIssuer && <th>Email</th>}
            <th className="text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(c => {
            const party = isIssuer ? c.recipient : c.issuer
            const isBusy = !!busy[c.id]
            return (
              <React.Fragment key={c.id}>
                <tr className="hover">
                  <td>
                    <span className="font-medium">{c.achievement?.name ?? c.name}</span>
                  </td>
                  <td className="text-base-content/70">{party?.name ?? '—'}</td>
                  <td className="text-base-content/70 whitespace-nowrap">{fmt(c.issuanceDate)}</td>
                  <td><StatusBadge c={c} /></td>
                  {isIssuer && (
                    <td>
                      {c.emailSent
                        ? <span className="badge badge-ghost badge-xs">Sent</span>
                        : <span className="badge badge-warning badge-xs">Pending</span>}
                    </td>
                  )}
                  <td>
                    <div className="flex justify-end gap-1">
                      {c.uid && (
                        <a href={`/credentials/${c.uid}`} className="btn btn-ghost btn-xs">View</a>
                      )}
                      {isIssuer && !c.revoked && (
                        <button
                          onClick={() => revoke(c.id)}
                          className="btn btn-ghost btn-xs text-error"
                          disabled={isBusy}
                        >
                          {busy[c.id] === 'revoke' ? <span className="loading loading-spinner loading-xs" /> : 'Revoke'}
                        </button>
                      )}
                      {isIssuer && (
                        <button
                          onClick={() => resend(c.id)}
                          className="btn btn-ghost btn-xs"
                          disabled={isBusy}
                        >
                          {busy[c.id] === 'resend' ? <span className="loading loading-spinner loading-xs" /> : 'Resend'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
                {errors[c.id] && (
                  <tr>
                    <td colSpan={isIssuer ? 6 : 5} className="pt-0 pb-1">
                      <span className="text-error text-xs">{errors[c.id]}</span>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
