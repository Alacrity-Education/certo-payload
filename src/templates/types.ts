import type { ComponentType } from 'react'

/**
 * A fully-resolved, presentation-ready snapshot of a credential.
 *
 * Templates receive ONLY this object — they never touch Payload documents,
 * media relationships, or the database. Everything a layout could need
 * (resolved image URLs, formatted dates, derived status, a pre-rendered QR
 * data URL) is computed once in `build-view.ts` and handed over here.
 */
export interface CredentialView {
  /** Public credential identifier (UUID). */
  uid: string
  /** Credential display name (falls back to the achievement name). */
  credentialName: string

  achievement: {
    name: string
    description: string | null
    criteriaNarrative: string | null
    /** Badge / achievement type, e.g. "Badge", "Certificate". */
    type: string | null
    /** Absolute URL of the badge image, or null. */
    badgeImageUrl: string | null
  }

  issuer: {
    name: string
    imageUrl: string | null
    url: string | null
    email: string | null
    /** LinkedIn numeric organization id (from LINKEDIN_ORG_ID), if configured. */
    linkedinOrgId: string | null
  }

  recipient: {
    name: string
  }

  /** ISO date strings, as stored. */
  issuanceDateISO: string
  expirationDateISO: string | null
  /** Human-friendly localized labels (e.g. "January 1, 2026"). */
  issuanceDateLabel: string
  expirationDateLabel: string | null

  revoked: boolean
  expired: boolean
  statusLabel: 'Valid' | 'Expired' | 'Revoked'

  /** Public URLs for this credential. */
  publicUrl: string
  verifyUrl: string
  jsonUrl: string

  /** Pre-rendered QR code (PNG data URL) pointing at the verify page, or null. */
  qrDataUrl: string | null

  /** Short signing-algorithm label derived from the proof, e.g. "Ed25519 signed". */
  signingLabel: string | null
}

/**
 * A credential template = a matched pair of layouts, selected together per
 * achievement:
 *  - `Page`  renders the browser view a recipient sees at /credentials/:uid
 *  - `Print` renders the print / PDF certificate (shown via CSS print rules)
 *
 * To add a template, create `src/templates/registry/<id>/template.tsx` with a
 * default export of this shape. The generator (`npm run generate:templates`)
 * discovers it automatically — no central list to edit.
 */
export interface CredentialTemplate {
  /** Stable unique id, persisted on the achievement. Use kebab-case. */
  id: string
  /** Human-readable name shown in the template picker. */
  name: string
  /** One-line description shown in the picker. */
  description?: string
  Page: ComponentType<{ view: CredentialView }>
  Print: ComponentType<{ view: CredentialView }>
}

/** The lightweight metadata half of a template (safe to import anywhere). */
export type CredentialTemplateMeta = Pick<CredentialTemplate, 'id' | 'name' | 'description'>
