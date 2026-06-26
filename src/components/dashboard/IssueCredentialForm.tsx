'use client'
import React, { useState } from 'react'
import { useRouter } from 'next/navigation'

interface AchievementOption {
  id: number
  name: string
  type: string
}

interface Props {
  achievements: AchievementOption[]
  defaultAchievementId?: number
}

export function IssueCredentialForm({ achievements, defaultAchievementId }: Props) {
  const router = useRouter()
  const [achievementId, setAchievementId] = useState<number>(
    defaultAchievementId ?? achievements[0]?.id ?? 0,
  )
  const [recipientName, setRecipientName] = useState('')
  const [recipientEmail, setRecipientEmail] = useState('')
  const [expirationDate, setExpirationDate] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const res = await fetch('/api/issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          achievementId,
          recipientName,
          recipientEmail,
          expirationDate: expirationDate || undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Something went wrong')
        return
      }
      setSuccess(true)
      // Hard navigation: /credentials is in (frontend) root layout
      const uid = data.credential?.uid
      if (uid) {
        setTimeout(() => { window.location.href = `/credentials/${uid}` }, 1200)
      } else {
        setTimeout(() => router.push('/dashboard/credentials'), 1200)
      }
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="alert alert-success">
        <span>✓ Credential issued! Redirecting…</span>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="card card-bordered bg-base-100">
      <div className="card-body gap-5 ">
        <label className="form-control flex justify-between">
          <div className="label">
            <span className="label-text font-medium">Achievement</span>
          </div>
          <select
            className="select select-bordered"
            value={achievementId}
            onChange={(e) => setAchievementId(Number(e.target.value))}
            required
          >
            {achievements.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.type})
              </option>
            ))}
          </select>
        </label>

        <div className="divider my-0 text-xs text-base-content/40">Recipient</div>

        <label className="form-control flex justify-between">
          <div className="label">
            <span className="label-text font-medium">Full name</span>
          </div>
          <input
            type="text"
            className="input input-bordered"
            placeholder="Jane Doe"
            value={recipientName}
            onChange={(e) => setRecipientName(e.target.value)}
            required
          />
        </label>

        <label className="form-control flex justify-between">
          <div className="label">
            <span className="label-text font-medium">Email address</span>
          </div>
          <input
            type="email"
            className="input input-bordered"
            placeholder="jane@example.com"
            value={recipientEmail}
            onChange={(e) => setRecipientEmail(e.target.value)}
            required
          />
        </label>

        <label className="form-control flex justify-between">
          <div className="label">
            <span className="label-text font-medium">Expiration date</span>
            <span className="label-text-alt text-base-content/50">Optional</span>
          </div>
          <input
            type="date"
            className="input input-bordered"
            value={expirationDate}
            onChange={(e) => setExpirationDate(e.target.value)}
            min={new Date().toISOString().split('T')[0]}
          />
        </label>

        {error && (
          <div className="alert alert-error text-sm">
            <span>{error}</span>
          </div>
        )}

        <div className="card-actions justify-end pt-2">
          <a href="/dashboard" className="btn btn-ghost">
            Cancel
          </a>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? <span className="loading loading-spinner loading-sm" /> : 'Issue credential'}
          </button>
        </div>
      </div>
    </form>
  )
}
