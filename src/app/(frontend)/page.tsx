import React from 'react'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { lookupCredential } from '@/lib/credentials/lookup'
import { RavenMark } from '@/templates/registry/volunteer/Raven'

const ERRORS = {
  invalid: 'That doesn’t look like a credential ID. Check it and try again.',
  not_found: 'No credential has this ID. Check it for typos and try again.',
  ambiguous: 'More than one credential starts with this ID. Scan the QR code or paste the full link instead.',
}

/** The form submits back here with ?id=…, so it works without JavaScript. */
export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string | string[] }>
}) {
  const { id: param } = await searchParams
  const id = (Array.isArray(param) ? param[0] : param)?.trim() ?? ''

  let error: string | null = null
  if (id) {
    const result = await lookupCredential(await getPayload({ config }), id)
    if ('uid' in result) redirect(`/credentials/${result.uid}`)
    error = ERRORS[result.error]
  }

  return (
    <div className="min-h-svh flex flex-col">
      <header className="flex items-center justify-between px-5 py-4 sm:px-8">
        <span className="flex items-center gap-2.5 font-semibold text-primary">
          <RavenMark className="h-7 w-auto" />
          Alacrity OpenBadges
        </span>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- route handler that redirects to Authentik: needs a full navigation */}
        <a href="/api/auth/authentik/login?next=/dashboard" className="btn btn-ghost btn-sm">
          Sign in
        </a>
      </header>

      <main className="flex-1 flex items-center justify-center px-5 pb-28 pt-10">
        <div className="w-full max-w-xl">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">View a credential</h1>
          <p id="id-hint" className="mt-3 text-base-content/70">
            Enter the ID printed on the certificate, or paste its link.
          </p>

          <form action="/" method="get" className="mt-8 flex flex-col sm:flex-row gap-3">
            <input
              name="id"
              type="text"
              defaultValue={id}
              required
              autoFocus
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-label="Credential ID"
              aria-describedby={error ? 'id-error id-hint' : 'id-hint'}
              aria-invalid={error ? true : undefined}
              placeholder="e.g. 3f9a1c07"
              className={`input input-lg w-full sm:flex-1 ${error ? 'input-error' : ''}`}
            />
            <button type="submit" className="btn btn-primary btn-lg">
              View
            </button>
          </form>

          {error && (
            <p id="id-error" role="alert" className="mt-3 text-sm text-red-700">
              {error}
            </p>
          )}
        </div>
      </main>
    </div>
  )
}
