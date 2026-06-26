import { importPKCS8 } from 'jose'
import { createPrivateKey, createPublicKey, type KeyObject } from 'crypto'

function getPrivateKeyPEM(): string {
  const pkcs8b64 = process.env.ED25519_PRIVATE_KEY_PKCS8
  if (!pkcs8b64) throw new Error('ED25519_PRIVATE_KEY_PKCS8 env var not set')
  return Buffer.from(pkcs8b64, 'base64').toString('utf8')
}

export async function loadPrivateKey() {
  return importPKCS8(getPrivateKeyPEM(), 'EdDSA')
}

/** Node.js Ed25519 private key object for raw (PureEdDSA) signing. */
export function loadNodePrivateKey(): KeyObject {
  return createPrivateKey(getPrivateKeyPEM())
}

/** Node.js Ed25519 public key object, derived from the private key. */
export function loadNodePublicKey(): KeyObject {
  return createPublicKey(loadNodePrivateKey())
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

/** Decodes a base58btc (Bitcoin alphabet) string into bytes. */
export function fromBase58(str: string): Buffer {
  const base = BigInt(58)
  let num = 0n
  for (const char of str) {
    const idx = BASE58_ALPHABET.indexOf(char)
    if (idx === -1) throw new Error(`Invalid base58 character: ${char}`)
    num = num * base + BigInt(idx)
  }
  let hex = num.toString(16)
  if (hex.length % 2) hex = '0' + hex
  const bytes = hex === '0' ? Buffer.alloc(0) : Buffer.from(hex, 'hex')
  // Restore leading zero bytes (encoded as leading '1's)
  let leadingZeros = 0
  for (const char of str) {
    if (char === '1') leadingZeros++
    else break
  }
  return Buffer.concat([Buffer.alloc(leadingZeros), bytes])
}

/** Decodes a multibase base58btc value (leading 'z') into bytes. */
export function decodeMultibaseBase58(value: string): Buffer {
  if (!value.startsWith('z')) throw new Error('Unsupported multibase prefix (expected base58btc "z")')
  return fromBase58(value.slice(1))
}

function toBase58(bytes: Buffer): string {
  let num = bytes.length ? BigInt('0x' + bytes.toString('hex')) : 0n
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

/** Encodes bytes as a multibase base58btc value (leading 'z'). */
export function encodeMultibaseBase58(bytes: Buffer): string {
  return 'z' + toBase58(bytes)
}
