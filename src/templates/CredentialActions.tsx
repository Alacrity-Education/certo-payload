'use client'
import React from 'react'
import { PrintButton } from '@/components/credential/PrintButton'
import { CopyLinkButton } from '@/components/credential/CopyLinkButton'
import type { CredentialView } from './types'

/**
 * The standard credential action row (print, copy link, verify, download JSON).
 * Templates render this wherever they want it in their `Page` layout, so the
 * actions are part of the template rather than fixed page chrome.
 *
 * `className` lets a template control alignment/spacing of the row.
 */
export function CredentialActions({
  view,
  className = 'flex justify-center gap-4 flex-wrap no-print',
}: {
  view: CredentialView
  className?: string
}) {
  const { uid } = view
  return (
    <div className={className}>
      <PrintButton />
      <CopyLinkButton />
      <a
        href={`/credentials/${uid}/verify`}
        className="btn btn-outline btn-sm md:btn-md bg-base-100 gap-2 border-2"
      >
        Verify
      </a>
      <a
        href={`/credentials/${uid}/json`}
        download={`credential-${uid}.json`}
        className="btn btn-outline btn-sm bg-base-100 md:btn-md  gap-2 border-2"
      >
        Download JSON
      </a>
      <CopyLinkButton
        path={`/credentials/${uid}/json`}
        label="Copy JSON link"
        copiedLabel="✓ JSON link copied!"
      />
    </div>
  )
}

export default CredentialActions
