import credentialsV2 from './contexts/credentials-v2.json'
import obV3p0 from './contexts/ob-v3p0-3.0.3.json'
import ed25519_2020 from './contexts/ed25519-2020-v1.json'

/**
 * Static JSON-LD document loader for credential canonicalization.
 *
 * All contexts referenced by issued credentials are vendored locally so
 * signing/verification is deterministic and never makes network calls
 * (which would be slow, non-reproducible, and a verification-time dependency
 * on remote hosts staying up).
 */
interface RemoteDocument {
  contextUrl?: string
  documentUrl: string
  document: object
}

const CONTEXTS: Record<string, object> = {
  'https://www.w3.org/ns/credentials/v2': credentialsV2,
  'https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.3.json': obV3p0,
  'https://w3id.org/security/suites/ed25519-2020/v1': ed25519_2020,
}

export async function documentLoader(url: string): Promise<RemoteDocument> {
  const context = CONTEXTS[url]
  if (context) {
    return {
      documentUrl: url,
      document: context,
    }
  }
  throw new Error(`Refused to load unknown context URL during canonicalization: ${url}`)
}
