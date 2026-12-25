/**
 * Builds the unsigned OBv3 JSON-LD credential document.
 * Context URLs match the original Strapi implementation exactly.
 */

const PUBLIC_URL = () => process.env.PUBLIC_URL || process.env.PAYLOAD_PUBLIC_SERVER_URL || 'http://localhost:3000'

function absoluteMediaUrl(imageField: { url?: string } | string | null | undefined): string | undefined {
  if (!imageField) return undefined
  const url = typeof imageField === 'string' ? imageField : imageField.url
  if (!url) return undefined
  if (url.startsWith('http')) return url
  return PUBLIC_URL() + url
}

export interface UnsignedCredentialInput {
  uid: string
  name: string
  issuanceDate: string | Date
  expirationDate?: string | Date | null
  issuer: {
    id: string
    name: string
    url?: string | null
    image?: { url?: string } | string | null
  }
  recipient: {
    id: string
    email?: string | null
  }
  recipientDid?: string | null
  achievement: {
    /** Absolute URL identifying the achievement. */
    id: string
    name: string
    description: string
    image?: { url?: string } | string | null
    criteria: { narrative: string }
  }
}

export function buildUnsignedCredential(input: UnsignedCredentialInput): Record<string, unknown> {
  const base = PUBLIC_URL()
  const issuerImageId = absoluteMediaUrl(input.issuer.image)
  const achievementImageId = absoluteMediaUrl(input.achievement.image)

  const doc: Record<string, unknown> = {
    '@context': [
      'https://www.w3.org/ns/credentials/v2',
      'https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.3.json',
      'https://w3id.org/security/suites/ed25519-2020/v1',
    ],
    id: `${base}/credentials/${input.uid}`,
    type: ['VerifiableCredential', 'OpenBadgeCredential'],
    name: input.achievement.name,
    issuer: {
      id: `${base}/api/profiles/${input.issuer.id}/issuer`,
      type: ['Profile'],
      name: input.issuer.name,
      ...(input.issuer.url ? { url: input.issuer.url } : {}),
      ...(issuerImageId ? { image: { id: issuerImageId, type: 'Image' } } : {}),
    },
    // VC 2.0 terms used for the signed graph (validFrom/validUntil are defined
    // in the v2 context and are what the Data Integrity proof covers).
    validFrom: new Date(input.issuanceDate).toISOString(),
    ...(input.expirationDate
      ? { validUntil: new Date(input.expirationDate).toISOString() }
      : {}),
    // VC 1.1 aliases for compatibility with older OBv3 *plain-JSON* schemas that
    // still require `issuanceDate`/`expirationDate`. These are not defined in the
    // v2/OB contexts, so JSON-LD canonicalization drops them — the signed canonical
    // form is unchanged and they carry the same values as validFrom/validUntil.
    issuanceDate: new Date(input.issuanceDate).toISOString(),
    ...(input.expirationDate
      ? { expirationDate: new Date(input.expirationDate).toISOString() }
      : {}),
    credentialSubject: {
      id: input.recipientDid ||
        (input.recipient.email ? `mailto:${input.recipient.email}` : `${base}/api/profiles/${input.recipient.id}`),
      type: ['AchievementSubject'],
      achievement: {
        id: input.achievement.id,
        type: ['Achievement'],
        name: input.achievement.name,
        description: input.achievement.description,
        ...(achievementImageId ? { image: { id: achievementImageId, type: 'Image' } } : {}),
        criteria: { narrative: input.achievement.criteria.narrative },
      },
    },
  }

  return doc
}
