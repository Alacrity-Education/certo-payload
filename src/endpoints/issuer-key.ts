import type { Endpoint } from 'payload'
import { derivePublicKeyMultibase } from '../lib/credentials/keys'

const PUBLIC_URL = () => process.env.PUBLIC_URL || process.env.PAYLOAD_PUBLIC_SERVER_URL || 'http://localhost:3000'

/**
 * GET /api/issuer-key
 * Returns the platform's Ed25519 public key as a JSON-LD VerificationMethod document.
 * This is the URL referenced inside every credential's proof.verificationMethod.
 */
export const issuerKeyEndpoint: Endpoint = {
  path: '/issuer-key',
  method: 'get',
  handler: async () => {
    const base = PUBLIC_URL()
    const publicKeyMultibase = await derivePublicKeyMultibase()

    const doc = {
      '@context': 'https://w3id.org/security/v2',
      id: `${base}/api/issuer-key`,
      type: 'Ed25519VerificationKey2020',
      controller: base,
      publicKeyMultibase,
    }

    return new Response(JSON.stringify(doc), {
      status: 200,
      headers: { 'Content-Type': 'application/ld+json' },
    })
  },
}
