import { importPKCS8 } from 'jose'
import { createPrivateKey, createPublicKey } from 'crypto'

function getPrivateKeyPEM(): string {
  const pkcs8b64 = process.env.ED25519_PRIVATE_KEY_PKCS8
  if (!pkcs8b64) throw new Error('ED25519_PRIVATE_KEY_PKCS8 env var not set')
  return Buffer.from(pkcs8b64, 'base64').toString('utf8')
}

export async function loadPrivateKey() {
  return importPKCS8(getPrivateKeyPEM(), 'EdDSA')
}

/**
 * Derives the platform's Ed25519 public key in multibase format (z + base58btc).
 * Uses Node.js crypto to extract raw public key bytes from the PKCS8 PEM,
 * avoiding the jose extractable-key limitation.
 */
export async function derivePublicKeyMultibase(): Promise<string> {
  const pem = getPrivateKeyPEM()
  const nodePrivKey = createPrivateKey(pem)
  const nodePubKey = createPublicKey(nodePrivKey)
  // SPKI DER for Ed25519: last 32 bytes are the raw public key
  const spkiDer = nodePubKey.export({ type: 'spki', format: 'der' }) as Buffer
  const rawPubKeyBytes = spkiDer.slice(-32)

  // Multibase base58btc with Ed25519VerificationKey2020 prefix (0xed 0x01)
  const prefixed = Buffer.concat([Buffer.from([0xed, 0x01]), rawPubKeyBytes])
  return 'z' + toBase58(prefixed)
}

// Minimal base58btc encoder (Bitcoin alphabet)
const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'

function toBase58(bytes: Buffer): string {
  let num = BigInt('0x' + bytes.toString('hex'))
  let result = ''
  const base = BigInt(58)
  while (num > 0n) {
    result = BASE58_ALPHABET[Number(num % base)] + result
    num = num / base
  }
  for (const byte of bytes) {
    if (byte === 0) result = '1' + result
    else break
  }
  return result
}
