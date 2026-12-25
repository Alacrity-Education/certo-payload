import { jwtVerify, importSPKI } from 'jose'
import { createHash, sign as edSign, verify as edVerify } from 'crypto'
import jsonld from 'jsonld'
import { loadNodePrivateKey, loadNodePublicKey, encodeMultibaseBase58, decodeMultibaseBase58 } from './keys'
import { buildUnsignedCredential } from './document'
import { documentLoader } from './document-loader'
import type { BasePayload, PayloadRequest } from 'payload'
import type { Credential } from '../../payload-types'

const PUBLIC_URL = () => process.env.PUBLIC_URL || process.env.PAYLOAD_PUBLIC_SERVER_URL || 'http://localhost:3000'

const PROOF_TYPE = 'Ed25519Signature2020'

/**
 * URDNA2015 RDF canonicalization to N-Quads.
 *
 * `safe: false` so that VC 1.1 alias terms we add for older plain-JSON schemas
 * (issuanceDate/expirationDate) — which are undefined in the v2/OB contexts — are
 * silently dropped rather than throwing. They are absent from the canonical form,
 * so the proof covers exactly the defined VC 2.0 graph.
 */
async function canonize(doc: Record<string, unknown>): Promise<string> {
  // Cast: @types/jsonld omits the `safe` option and over-narrows the document
  // loader signature; the runtime behaviour is correct.
  return jsonld.canonize(doc as jsonld.JsonLdDocument, {
    algorithm: 'URDNA2015',
    format: 'application/n-quads',
    documentLoader: documentLoader as never,
    safe: false,
  } as object)
}

/**
 * Computes the Data Integrity signing input for the Ed25519Signature2020 suite:
 * sha256(canonical proof config) || sha256(canonical document).
 */
async function buildSignData(
  document: Record<string, unknown>,
  proofConfig: Record<string, unknown>,
): Promise<Buffer> {
  const [docNQuads, proofNQuads] = await Promise.all([canonize(document), canonize(proofConfig)])
  const docHash = createHash('sha256').update(docNQuads).digest()
  const proofHash = createHash('sha256').update(proofNQuads).digest()
  return Buffer.concat([proofHash, docHash])
}

/**
 * Builds the full signed OBv3 credential document with a W3C Data Integrity
 * `Ed25519Signature2020` proof (multibase `proofValue` over the canonicalized
 * document), as required by external OBv3 validators.
 */
export async function buildAndSignCredential(
  credentialDoc: Credential,
  payload: BasePayload,
  /** Pass inside hooks, to see documents created in the same transaction. */
  req?: PayloadRequest,
): Promise<{ verifiableCredential: Record<string, unknown>; proof: Record<string, unknown>[]; jws: string }> {
  const issuerId = typeof credentialDoc.issuer === 'object' ? credentialDoc.issuer.id : credentialDoc.issuer
  const recipientId = typeof credentialDoc.recipient === 'object' ? credentialDoc.recipient.id : credentialDoc.recipient
  const { achievement: achievementRef, oneTime: oneTimeRef } = credentialDoc
  const contentRef = oneTimeRef ?? achievementRef
  if (!contentRef) throw new Error('Credential has neither an achievement nor one-time text')
  const contentId = typeof contentRef === 'object' ? contentRef.id : contentRef

  const [issuerProfile, recipientProfile, achievement] = await Promise.all([
    payload.findByID({ collection: 'profiles', id: issuerId, depth: 1, req }),
    payload.findByID({ collection: 'profiles', id: recipientId, depth: 1, req }),
    oneTimeRef
      ? payload.findByID({ collection: 'one-time-credentials', id: contentId, depth: 1, req })
      : payload.findByID({ collection: 'achievements', id: contentId, depth: 1, req }),
  ])

  const uid = credentialDoc.uid ?? credentialDoc.id.toString()
  const unsignedDoc = buildUnsignedCredential({
    uid,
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
      // A one-time credential defines its achievement itself; there is no shared one.
      id: oneTimeRef
        ? `${PUBLIC_URL()}/credentials/${uid}#achievement`
        : `${PUBLIC_URL()}/api/achievements/${achievement.id}`,
      name: achievement.name as string,
      description: achievement.description as string,
      image: achievement.image as { url?: string } | null,
      criteria: achievement.criteria as { narrative: string },
    },
  })

  // Proof configuration is canonicalized with the same @context as the document
  // so that proof terms (type, verificationMethod, …) expand identically.
  const proofConfig: Record<string, unknown> = {
    '@context': unsignedDoc['@context'],
    type: PROOF_TYPE,
    created: new Date().toISOString(),
    verificationMethod: `${PUBLIC_URL()}/api/profiles/${issuerId}/keys`,
    proofPurpose: 'assertionMethod',
  }

  const signData = await buildSignData(unsignedDoc, proofConfig)
  const signature = edSign(null, signData, loadNodePrivateKey())
  const proofValue = encodeMultibaseBase58(signature)

  // Final proof drops the @context (inherited from the enclosing document).
  const proof: Record<string, unknown> = {
    type: PROOF_TYPE,
    created: proofConfig.created,
    verificationMethod: proofConfig.verificationMethod,
    proofPurpose: proofConfig.proofPurpose,
    proofValue,
  }

  // `proof` is an array: required by older OBv3 plain-JSON schemas and accepted
  // (oneOf object|array) by the current one.
  const proofArray = [proof]
  const verifiableCredential = { ...unsignedDoc, proof: proofArray }

  // `jws` is retained on the model for backwards compatibility; the signature
  // now lives in `proof.proofValue`.
  return { verifiableCredential, proof: proofArray, jws: '' }
}

type Check = { id: string; name: string; status: string; message: string }

/**
 * Verifies a signed OBv3 credential's proof.
 * Supports the current Data Integrity `proofValue` proofs and legacy `jws` proofs.
 */
export async function verifyCredentialJws(
  verifiableCredential: Record<string, unknown>,
): Promise<{ verified: boolean; checks: Check[] }> {
  const checks: Check[] = []

  // Expiration check (VC 2.0 `validUntil`, with legacy `expirationDate` fallback).
  const expDate = (verifiableCredential.validUntil || verifiableCredential.expirationDate) as string | undefined
  if (expDate && new Date(expDate) < new Date()) {
    checks.push({ id: 'expiration', name: 'Expiration', status: 'error', message: 'Credential has expired' })
    return { verified: false, checks }
  }
  checks.push({ id: 'expiration', name: 'Expiration', status: 'success', message: 'Not expired' })

  const rawProof = verifiableCredential.proof
  const proof = (Array.isArray(rawProof) ? rawProof[0] : rawProof) as Record<string, unknown> | undefined
  if (!proof) {
    checks.push({ id: 'signature', name: 'Signature', status: 'error', message: 'No proof found' })
    return { verified: false, checks }
  }

  try {
    if (proof.proofValue) {
      await verifyDataIntegrity(verifiableCredential, proof)
    } else if (proof.jws) {
      await verifyLegacyJws(proof.jws as string)
    } else {
      throw new Error("No 'proofValue' in proof")
    }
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

/** Verifies a Data Integrity Ed25519Signature2020 proof. */
async function verifyDataIntegrity(
  verifiableCredential: Record<string, unknown>,
  proof: Record<string, unknown>,
): Promise<void> {
  const document = { ...verifiableCredential }
  delete (document as Record<string, unknown>).proof

  const proofConfig: Record<string, unknown> = {
    '@context': verifiableCredential['@context'],
    type: proof.type,
    created: proof.created,
    verificationMethod: proof.verificationMethod,
    proofPurpose: proof.proofPurpose,
  }

  const signData = await buildSignData(document, proofConfig)
  const signature = decodeMultibaseBase58(proof.proofValue as string)

  if (!edVerify(null, signData, loadNodePublicKey(), signature)) {
    throw new Error('Invalid signature')
  }
}

/** Verifies a legacy JWS proof (credentials issued before Data Integrity). */
async function verifyLegacyJws(jws: string): Promise<void> {
  const spkiPem = loadNodePublicKey().export({ type: 'spki', format: 'pem' }) as string
  const publicKey = await importSPKI(spkiPem, 'EdDSA')
  await jwtVerify(jws, publicKey)
}
