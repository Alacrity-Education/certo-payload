import type { Endpoint } from 'payload'
import { derivePublicKeyMultibase } from '../lib/credentials/keys'

const PUBLIC_URL = () => process.env.PUBLIC_URL || process.env.PAYLOAD_PUBLIC_SERVER_URL || 'http://localhost:3000'

function absoluteMediaUrl(field: unknown): string | undefined {
  if (!field || typeof field !== 'object') return undefined
  const url = (field as { url?: string }).url
  if (!url) return undefined
  return url.startsWith('http') ? url : PUBLIC_URL() + url
}

/**
 * GET /api/profiles/:id/keys
 *
 * Resolves the `proof.verificationMethod` URL embedded in every credential.
 * Returns the issuer's Ed25519 public key as a JSON-LD VerificationMethod
 * document so external validators can dereference it and verify the signature.
 */
export const profileKeysEndpoint: Endpoint = {
  path: '/:id/keys',
  method: 'get',
  handler: async (req) => {
    const { id } = req.routeParams as { id: string }
    const base = PUBLIC_URL()

    let profile
    try {
      profile = await req.payload.findByID({ collection: 'profiles', id, depth: 0 })
    } catch {
      return Response.json({ error: 'Profile not found' }, { status: 404 })
    }
    if (!profile) {
      return Response.json({ error: 'Profile not found' }, { status: 404 })
    }

    const publicKeyMultibase =
      (profile.publicKeyMultibase as string | undefined) || (await derivePublicKeyMultibase())

    const doc = {
      '@context': 'https://w3id.org/security/v2',
      id: `${base}/api/profiles/${id}/keys`,
      type: 'Ed25519VerificationKey2020',
      controller: `${base}/api/profiles/${id}/issuer`,
      publicKeyMultibase,
    }

    return new Response(JSON.stringify(doc), {
      status: 200,
      headers: { 'Content-Type': 'application/ld+json' },
    })
  },
}

/**
 * GET /api/profiles/:id/issuer
 *
 * Resolves the credential's `issuer.id`. Returns the issuer as an OBv3 Profile
 * document whose `assertionMethod` points back at the key above, so validators
 * can confirm the signing key is authorised by the issuer.
 */
export const profileIssuerEndpoint: Endpoint = {
  path: '/:id/issuer',
  method: 'get',
  handler: async (req) => {
    const { id } = req.routeParams as { id: string }
    const base = PUBLIC_URL()

    let profile
    try {
      profile = await req.payload.findByID({ collection: 'profiles', id, depth: 1 })
    } catch {
      return Response.json({ error: 'Profile not found' }, { status: 404 })
    }
    if (!profile) {
      return Response.json({ error: 'Profile not found' }, { status: 404 })
    }

    const imageUrl = absoluteMediaUrl(profile.image)

    const doc = {
      '@context': [
        'https://www.w3.org/ns/credentials/v2',
        'https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.3.json',
      ],
      id: `${base}/api/profiles/${id}/issuer`,
      type: ['Profile'],
      name: profile.name,
      ...(profile.url ? { url: profile.url } : {}),
      ...(imageUrl ? { image: { id: imageUrl, type: 'Image' } } : {}),
      assertionMethod: [`${base}/api/profiles/${id}/keys`],
    }

    return new Response(JSON.stringify(doc), {
      status: 200,
      headers: { 'Content-Type': 'application/ld+json' },
    })
  },
}
