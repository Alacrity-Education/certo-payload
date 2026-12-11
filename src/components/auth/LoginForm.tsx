'use client'
import React, { useState } from 'react'

export default function LoginForm({
  authentikEnabled,
  initialError,
}: {
  authentikEnabled: boolean
  initialError: string | null
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(initialError)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const res = await fetch('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.errors?.[0]?.message ?? data.message ?? 'Login failed')
        return
      }
      // Hard navigation: login is in (frontend) root layout, dashboard is in (dashboard) root layout
      window.location.href = '/dashboard'
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="card card-bordered bg-base-100 shadow-lg w-full max-w-sm">
        <div className="card-body gap-4">
          <h1 className="card-title text-2xl">Sign in to Alacrity OpenBadges</h1>

          {error && (
            <div className="alert alert-error text-sm">
              <span>{error}</span>
            </div>
          )}

          {authentikEnabled && (
            <>
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- route handler that redirects to Authentik: needs a full navigation, not client-side routing */}
              <a href="/api/auth/authentik/login?next=/dashboard" className="btn btn-primary">
                Sign in with Authentik
              </a>
              <div className="divider text-xs text-base-content/60 my-0">or with a local account</div>
            </>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="form-control">
              <div className="label"><span className="label-text">Email</span></div>
              <input
                type="email"
                className="input input-bordered"
                placeholder="you@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                autoFocus
              />
            </label>

            <label className="form-control">
              <div className="label"><span className="label-text">Password</span></div>
              <input
                type="password"
                className="input input-bordered"
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
            </label>

            <button
              type="submit"
              className={`btn mt-2 ${authentikEnabled ? 'btn-outline' : 'btn-primary'}`}
              disabled={loading}
            >
              {loading ? <span className="loading loading-spinner loading-sm" /> : 'Sign in'}
            </button>
          </form>

          <p className="text-sm text-center text-base-content/60">
            Contact your administrator to request an account.
          </p>
        </div>
      </div>
    </main>
  )
}
