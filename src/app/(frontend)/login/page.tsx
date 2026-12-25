import React from 'react'
import {
  AUTHENTIK_ERROR_MESSAGES,
  isAuthentikEnabled,
  type AuthentikErrorCode,
} from '@/lib/auth/authentik-settings'

// Rendered per request so Authentik env vars are read at runtime (Docker), not at build.
export const dynamic = 'force-dynamic'

export const metadata = { title: 'Sign in' }

/** Staff sign in with Authentik only. The local break-glass account uses /admin. */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ authentik_error?: string }>
}) {
  const { authentik_error: param } = await searchParams
  const enabled = isAuthentikEnabled()
  const code = enabled ? param : 'not_configured'
  const error =
    code && Object.hasOwn(AUTHENTIK_ERROR_MESSAGES, code)
      ? AUTHENTIK_ERROR_MESSAGES[code as AuthentikErrorCode]
      : null

  return (
    <main className="min-h-svh flex items-center justify-center px-5">
      <div className="w-full max-w-sm flex flex-col gap-5">
        <h1 className="text-2xl font-semibold tracking-tight">Staff sign-in</h1>

        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}

        {enabled && (
          // eslint-disable-next-line @next/next/no-html-link-for-pages -- route handler that redirects to Authentik: needs a full navigation, not client-side routing
          <a href="/api/auth/authentik/login?next=/dashboard" className="btn btn-primary">
            Sign in with Authentik
          </a>
        )}

        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- plain link, like the rest of the site */}
        <a href="/" className="link link-hover text-sm text-base-content/70">
          View a credential instead
        </a>
      </div>
    </main>
  )
}
