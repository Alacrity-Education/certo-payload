import { SignJWT, jwtVerify, importSPKI } from 'jose'
import { createPrivateKey, createPublicKey } from 'crypto'
import { loadPrivateKey } from './keys'
import { buildUnsignedCredential } from './document'
import type { BasePayload } from 'payload'
import type { Credential } from '../../payload-types'

const PUBLIC_URL = () => process.env.PUBLIC_URL || process.env.PAYLOAD_PUBLIC_SERVER_URL || 'http://localhost:3000'

/**
 * Builds the full signed OBv3 credential document.
 * Signing matches the original Certo implementation: SignJWT with EdDSA via jose.
 */
export async function buildAndSignCredential(
  credentialDoc: Credential,
  payload: BasePayload,
): Promise<{ verifiableCredential: Record<string, unknown>; proof: Record<string, unknown>; jws: string }> {
  const issuerId = typeof credentialDoc.issuer === 'object' ? credentialDoc.issuer.id : credentialDoc.issuer
  const recipientId = typeof credentialDoc.recipient === 'object' ? credentialDoc.recipient.id : credentialDoc.recipient
  const achievementId = typeof credentialDoc.achievement === 'object' ? credentialDoc.achievement.id : credentialDoc.achievement

  const [issuerProfile, recipientProfile, achievement] = await Promise.all([
    payload.findByID({ collection: 'profiles', id: issuerId, depth: 1 }),
    payload.findByID({ collection: 'profiles', id: recipientId, depth: 1 }),
    payload.findByID({ collection: 'achievements', id: achievementId, depth: 1 }),
  ])

  const unsignedDoc = buildUnsignedCredential({
    uid: credentialDoc.uid ?? credentialDoc.id.toString(),
    name: credentialDoc.name,
    issuanceDate: credentialDoc.issuanceDate,
    expirationDate: credentialDoc.expirationDate,
    issuer: {
      id: String(issuerProfile.id),
      name: issuerProfile.name as string,
      url: issuerProfile.url as string | undefined,
      image: issuerProfile.image as { url?: string } | null,
    },
    recipient: {
      id: String(recipientProfile.id),
      email: recipientProfile.email as string | undefined,
    },
    recipientDid: credentialDoc.recipientDid,
    achievement: {
      id: String(achievement.id),
      name: achievement.name as string,
      description: achievement.description as string,
      image: achievement.image as { url?: string } | null,
      criteria: achievement.criteria as { narrative: string },
    },
  })

  const privateKey = await loadPrivateKey()
  const base = PUBLIC_URL()

  // Sign the document (minus proof) as a JWT payload
  const credentialPayload = { ...unsignedDoc }
  delete credentialPayload.proof

  const jws = await new SignJWT(credentialPayload as Record<string, unknown>)
    .setProtectedHeader({ alg: 'EdDSA' })
    .sign(privateKey)

  const proof: Record<string, unknown> = {
    type: 'Ed25519Signature2020',
    created: new Date().toISOString(),
    verificationMethod: `${base}/api/profiles/${issuerId}/keys`,
    proofPurpose: 'assertionMethod',
    jws,
  }

  const verifiableCredential = { ...unsignedDoc, proof }

  return { verifiableCredential, proof, jws }
}

/**
 * Verifies a signed OBv3 credential's JWS proof.
 * Returns verified status and individual check results.
 */
export async function verifyCredentialJws(
  verifiableCredential: Record<string, unknown>,
): Promise<{ verified: boolean; checks: Array<{ id: string; name: string; status: string; message: string }> }> {
  const checks: Array<{ id: string; name: string; status: string; message: string }> = []

  // Revocation check is done at the endpoint level (not here)
  // Expiration check
  const expDate = verifiableCredential.expirationDate as string | undefined
  if (expDate && new Date(expDate) < new Date()) {
    checks.push({ id: 'expiration', name: 'Expiration', status: 'error', message: 'Credential has expired' })
    return { verified: false, checks }
  }
  checks.push({ id: 'expiration', name: 'Expiration', status: 'success', message: 'Not expired' })

  // Signature check
  const proof = verifiableCredential.proof as Record<string, unknown> | undefined
  if (!proof?.jws) {
    checks.push({ id: 'signature', name: 'Signature', status: 'error', message: 'No JWS proof found' })
    return { verified: false, checks }
  }

  try {
    // Derive public key via Node.js crypto (avoids jose non-extractable limitation)
    const pem = process.env.ED25519_PRIVATE_KEY_PKCS8
    if (!pem) throw new Error('ED25519_PRIVATE_KEY_PKCS8 not set')
    const nodePrivKey = createPrivateKey(Buffer.from(pem, 'base64').toString('utf8'))
    const nodePubKey = createPublicKey(nodePrivKey)
    const spkiPem = nodePubKey.export({ type: 'spki', format: 'pem' }) as string
    const publicKey = await importSPKI(spkiPem, 'EdDSA')
    await jwtVerify(proof.jws as string, publicKey)
    checks.push({ id: 'signature', name: 'Signature', status: 'success', message: 'Valid Ed25519 signature' })
  } catch (err) {
    checks.push({
      id: 'signature',
      name: 'Signature',
      status: 'error',
      message: err instanceof Error ? err.message : 'Invalid signature',
    })
    return { verified: false, checks }
  }

  return { verified: true, checks }
}
