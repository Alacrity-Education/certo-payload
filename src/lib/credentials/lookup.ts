import type { Payload } from 'payload'

/** Printed certificates show only the first 8 characters of the credential ID. */
const SHORT_ID_LENGTH = 8

export type LookupResult = { uid: string } | { error: 'invalid' | 'not_found' | 'ambiguous' }

/** Accepts a full ID, the short printed ID ("ID 1a2b3c4d") or a pasted credential link. */
export function parseCredentialId(input: string): string | null {
  const text = input.trim()
  const fromLink = /\/credentials\/([^/?#\s]+)/i.exec(text)?.[1]
  const id = (fromLink ?? text.replace(/^ID[\s:]+/i, '')).toLowerCase()
  return /^[a-z0-9-]{8,64}$/.test(id) ? id : null
}

/** Resolves what a visitor typed to the full ID of one credential. */
export async function lookupCredential(payload: Payload, input: string): Promise<LookupResult> {
  const id = parseCredentialId(input)
  if (!id) return { error: 'invalid' }

  const exact = await payload.find({
    collection: 'credentials',
    where: { uid: { equals: id } },
    depth: 0,
    limit: 1,
    select: { uid: true },
  })
  if (exact.docs[0]?.uid) return { uid: exact.docs[0].uid }

  if (id.length !== SHORT_ID_LENGTH) return { error: 'not_found' }

  // `like` matches anywhere in the ID, so keep only the ones that start with it.
  const { docs } = await payload.find({
    collection: 'credentials',
    where: { uid: { like: id } },
    depth: 0,
    pagination: false,
    select: { uid: true },
  })
  const matches = docs.flatMap(({ uid }) => (uid?.startsWith(id) ? [uid] : []))
  if (matches.length > 1) return { error: 'ambiguous' }
  return matches[0] ? { uid: matches[0] } : { error: 'not_found' }
}
