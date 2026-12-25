import type { Achievement, Credential, OneTimeCredential, Profile } from '@/payload-types'

/** The fields that say what a credential is for, whichever kind it is. */
export type CredentialContent = Pick<
  Achievement,
  'id' | 'name' | 'description' | 'criteria' | 'achievementType' | 'template'
> & { image?: Achievement['image'] | null }

/**
 * What a credential was awarded for: its own text for a one-time credential,
 * otherwise the shared achievement. Expects the relationships to be populated.
 */
export function credentialContent(doc: Credential): CredentialContent | null {
  const source = doc.oneTime ?? doc.achievement
  return source && typeof source === 'object' ? source : null
}

/** One-time credentials carry the name as typed for that certificate. */
export function credentialRecipientName(doc: Credential): string | null {
  const oneTime = doc.oneTime as OneTimeCredential | null | undefined
  return oneTime?.recipientName ?? (doc.recipient as Profile | null)?.name ?? null
}
