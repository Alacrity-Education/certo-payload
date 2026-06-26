import React from 'react'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import type { Metadata } from 'next'
import { verifyCredentialJws } from '@/lib/credentials/signing'
import { VerificationChecks } from '@/components/verify/VerificationChecks'

export async function generateMetadata({ params }: { params: Promise<{ uid: string }> }): Promise<Metadata> {
  const { uid } = await params
  return { title: `Verify credential ${uid}` }
}

export default async function VerifyPage({ params }: { params: Promise<{ uid: string }> }) {
  const { uid } = await params
  const payload = await getPayload({ config })

  const result = await payload.find({
    collection: 'credentials',
    where: { uid: { equals: uid } },
    depth: 1,
    limit: 1,
  })

  const doc = result.docs[0]
  if (!doc) notFound()

  const checks: Array<{ id: string; name: string; status: string; message: string }> = []
  let verified = true

  // Revocation — always checked independently (not part of the signed document)
  if (doc.revoked) {
    checks.push({ id: 'revocation', name: 'Revocation', status: 'error', message: 'Credential has been revoked' })
    verified = false
  } else {
    checks.push({ id: 'revocation', name: 'Revocation', status: 'success', message: 'Not revoked' })
  }

  // Expiration + Signature — delegate to verifyCredentialJws which handles both
  if (doc.verifiableCredential) {
    const sigResult = await verifyCredentialJws(doc.verifiableCredential as Record<string, unknown>)
    for (const check of sigResult.checks) {
      checks.push(check)
    }
    if (!sigResult.verified) verified = false
  } else {
    checks.push({ id: 'expiration', name: 'Expiration', status: 'error', message: 'No signed document found' })
    checks.push({ id: 'signature', name: 'Signature', status: 'error', message: 'No signed document found' })
    verified = false
  }

  return (
    <main className="max-w-xl mx-auto px-4 py-12">
      <div className="mb-8">
        <a href={`/credentials/${uid}`} className="btn btn-ghost btn-sm mb-6">
          ← Back to credential
        </a>
        <h1 className="text-2xl font-bold">Verification</h1>
        <p className="text-base-content/60 mt-1 text-sm">Independent checks on the integrity of this credential</p>
      </div>

      <VerificationChecks verified={verified} checks={checks} />
    </main>
  )
}
