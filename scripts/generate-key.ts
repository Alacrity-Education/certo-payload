#!/usr/bin/env node
/**
 * Generates a fresh Ed25519 private key and prints the base64-encoded PKCS8 DER.
 * Copy the output into ED25519_PRIVATE_KEY_PKCS8 in your .env file.
 *
 * Usage: npx tsx scripts/generate-key.ts
 */

import { generateKeyPairSync } from 'crypto'

const { privateKey, publicKey } = generateKeyPairSync('ed25519', {
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
})

const b64Private = Buffer.from(privateKey).toString('base64')

console.log('=== Ed25519 Key Generation ===\n')
console.log('Add this to your .env file:')
console.log(`ED25519_PRIVATE_KEY_PKCS8=${b64Private}`)
console.log('\nPublic key (PEM, for reference):')
console.log(publicKey)
