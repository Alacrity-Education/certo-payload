'use client'
import React from 'react'
import { CopyLinkButton } from '@/components/credential/CopyLinkButton'
import type { CredentialView } from './types'

/**
 * The standard credential action row (printable version, copy link, verify,
 * download JSON, add to LinkedIn). Templates render this wherever they want it
 * in their `Page` layout, so the actions are part of the template.
 *
 * `className` lets a template control alignment/spacing of the row.
 */
export function CredentialActions({
  view,
  className = 'flex justify-center gap-4 flex-wrap no-print',
  print = 'image',
}: {
  view: CredentialView
  className?: string
  /**
   * 'image': link to the pre-rendered A4 PNG (/api/credentials/:uid/certificate),
   * which is drawn for the AirBox design. 'browser': open the browser's print
   * dialog, which prints this template's own Print layout.
   */
  print?: 'image' | 'browser'
}) {
  const { uid } = view

  // LinkedIn "Add to profile" — a plain URL flow, no API key required.
  const issued = new Date(view.issuanceDateISO)
  const params: Record<string, string> = {
    startTask: 'CERTIFICATION_NAME',
    name: view.achievement.name,
    issueYear: String(issued.getFullYear()),
    issueMonth: String(issued.getMonth() + 1),
    certUrl: view.publicUrl,
    certId: uid,
  }
  // Prefer the verified organization id (links to the company page + logo);
  // fall back to the plain name when LINKEDIN_ORG_ID isn't configured.
  if (view.issuer.linkedinOrgId) params.organizationId = view.issuer.linkedinOrgId
  else params.organizationName = view.issuer.name
  if (view.expirationDateISO) {
    const exp = new Date(view.expirationDateISO)
    params.expirationYear = String(exp.getFullYear())
    params.expirationMonth = String(exp.getMonth() + 1)
  }
  const linkedInUrl = 'https://www.linkedin.com/profile/add?' + new URLSearchParams(params).toString()

  const btn = 'btn btn-outline btn-sm md:btn-md bg-base-100 gap-2 border-2'

  return (
    <div className={className}>
      {print === 'browser' ? (
        <button type="button" onClick={() => window.print()} className={btn}>
          Print / Save as PDF
        </button>
      ) : (
        // Printable A4 image — reliable across devices (fixes mobile print scaling).
        <a href={`/api/credentials/${uid}/certificate`} target="_blank" rel="noopener noreferrer" className={btn}>
          Get printed version
        </a>
      )}
      <CopyLinkButton />
      <a href={`/credentials/${uid}/verify`} className={btn}>
        Verify
      </a>
      <a href={`/credentials/${uid}/json`} download={`credential-${uid}.json`} className={btn}>
        Download JSON
      </a>
      <CopyLinkButton path={`/credentials/${uid}/json`} label="Copy JSON link" copiedLabel="✓ JSON link copied!" />
      <a href={linkedInUrl} target="_blank" rel="noopener noreferrer" className={btn}>
        Add to LinkedIn
      </a>
    </div>
  )
}

export default CredentialActions
