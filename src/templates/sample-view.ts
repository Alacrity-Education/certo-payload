import type { CredentialView } from './types'

/**
 * Build a fake {@link CredentialView} for previews (e.g. the dashboard template
 * picker), optionally seeded with a specific achievement's real details so the
 * preview reflects the achievement being edited.
 *
 * Kept dependency-free (no Payload, no QR generation) so it is safe to import
 * into client components.
 */
export function buildSampleView(overrides?: {
  achievementName?: string
  description?: string | null
  criteriaNarrative?: string | null
  achievementType?: string | null
  badgeImageUrl?: string | null
  issuerName?: string
  issuerImageUrl?: string | null
}): CredentialView {
  const name = overrides?.achievementName ?? 'Advanced TypeScript'
  return {
    uid: 'preview-0000-0000-0000',
    credentialName: name,
    achievement: {
      name,
      description:
        overrides?.description ??
        'Awarded for demonstrating mastery of advanced TypeScript concepts and patterns.',
      criteriaNarrative:
        overrides?.criteriaNarrative ?? 'Completed all modules and passed the final assessment.',
      type: overrides?.achievementType ?? 'Certificate',
      badgeImageUrl: overrides?.badgeImageUrl ?? null,
    },
    issuer: {
      name: overrides?.issuerName ?? 'Alacrity Academy',
      imageUrl: overrides?.issuerImageUrl ?? null,
      url: 'https://example.org',
      email: 'issuer@example.org',
      linkedinOrgId: null,
    },
    recipient: { name: 'Alex Doe' },
    issuanceDateISO: '2026-01-01T00:00:00.000Z',
    expirationDateISO: null,
    issuanceDateLabel: 'January 1, 2026',
    expirationDateLabel: null,
    revoked: false,
    expired: false,
    statusLabel: 'Valid',
    publicUrl: 'https://example.org/credentials/preview',
    verifyUrl: 'https://example.org/credentials/preview/verify',
    jsonUrl: 'https://example.org/credentials/preview/json',
    qrDataUrl: null,
    signingLabel: 'Ed25519 signed',
  }
}
