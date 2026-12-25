import QRCode from 'qrcode'
import type { Credential, Media, Profile } from '@/payload-types'
import { credentialContent, credentialRecipientName } from '@/lib/credentials/content'
import type { CredentialView } from './types'

const PUBLIC_URL = process.env.PUBLIC_URL || 'http://localhost:3000'

/** Resolve a Payload upload field (relationship or populated doc) to an absolute URL. */
export function mediaUrl(field: unknown): string | null {
  if (!field || typeof field !== 'object') return null
  const m = field as Media
  if (!m.url) return null
  return m.url.startsWith('http') ? m.url : PUBLIC_URL + m.url
}

function formatDate(iso: string | null | undefined): string | null {
  if (!iso) return null
  return new Date(iso).toLocaleDateString(undefined, { dateStyle: 'long' })
}

/** Derive a short signing-algorithm label from a credential proof, e.g. "Ed25519 signed". */
function signingLabelFromProof(proof: Credential['proof']): string | null {
  const type = (proof as Record<string, unknown> | null)?.type as string | undefined
  if (!type) return null
  return type.replace('Signature2020', '').replace('Signature2018', '').replace('Proof', '') + ' signed'
}

/**
 * Build the normalized, template-facing view of a credential. Resolves media
 * URLs, formats dates, derives status, and pre-renders the verify QR code.
 *
 * `depth: 3` is expected on the source document so issuer / recipient /
 * achievement / media relationships are populated objects.
 */
export async function buildCredentialView(doc: Credential): Promise<CredentialView> {
  const issuer = doc.issuer as Profile
  const achievement = credentialContent(doc)

  const uid = doc.uid ?? String(doc.id)
  const revoked = doc.revoked ?? false
  const expired = !!doc.expirationDate && new Date(doc.expirationDate) < new Date()
  const statusLabel: CredentialView['statusLabel'] = revoked ? 'Revoked' : expired ? 'Expired' : 'Valid'

  const publicUrl = `${PUBLIC_URL}/credentials/${uid}`
  const verifyUrl = `${publicUrl}/verify`
  const jsonUrl = `${publicUrl}/json`

  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 160,
    margin: 1,
    color: { dark: '#1a1a2e', light: '#ffffff00' },
  })

  return {
    uid,
    credentialName: achievement?.name ?? doc.name,
    achievement: {
      name: achievement?.name ?? doc.name,
      description: achievement?.description ?? null,
      criteriaNarrative: achievement?.criteria?.narrative ?? null,
      type: achievement?.achievementType ?? null,
      badgeImageUrl: mediaUrl(achievement?.image),
    },
    issuer: {
      name: issuer?.name ?? 'Unknown issuer',
      imageUrl: mediaUrl(issuer?.image),
      url: issuer?.url ?? null,
      email: issuer?.email ?? null,
      linkedinOrgId: process.env.LINKEDIN_ORG_ID || '86409175',
    },
    recipient: {
      name: credentialRecipientName(doc) ?? 'Unknown recipient',
    },
    issuanceDateISO: doc.issuanceDate,
    expirationDateISO: doc.expirationDate ?? null,
    issuanceDateLabel: formatDate(doc.issuanceDate) ?? '',
    expirationDateLabel: formatDate(doc.expirationDate),
    revoked,
    expired,
    statusLabel,
    publicUrl,
    verifyUrl,
    jsonUrl,
    qrDataUrl,
    signingLabel: signingLabelFromProof(doc.proof),
  }
}
