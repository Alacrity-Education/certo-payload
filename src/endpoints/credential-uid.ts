import type { Endpoint } from 'payload'
import { verifyCredentialJws } from '../lib/credentials/signing'

/** GET /api/credentials/uid/:uid — returns the full OBv3 JSON-LD document */
export const getCredentialByUid: Endpoint = {
  path: '/uid/:uid',
  method: 'get',
  handler: async (req) => {
    const { uid } = req.routeParams as { uid: string }

    const result = await req.payload.find({
      collection: 'credentials',
      where: { uid: { equals: uid } },
      depth: 2,
      limit: 1,
    })

    const doc = result.docs[0]
    if (!doc) {
      return Response.json({ error: 'Credential not found' }, { status: 404 })
    }
    if (doc.revoked) {
      return Response.json({ error: 'Credential has been revoked' }, { status: 410 })
    }

    return new Response(JSON.stringify(doc.verifiableCredential ?? {}), {
      status: 200,
      headers: { 'Content-Type': 'application/ld+json' },
    })
  },
}

/** GET /api/credentials/uid/:uid/verify — verification check */
export const verifyCredentialByUid: Endpoint = {
  path: '/uid/:uid/verify',
  method: 'get',
  handler: async (req) => {
    const { uid } = req.routeParams as { uid: string }

    const result = await req.payload.find({
      collection: 'credentials',
      where: { uid: { equals: uid } },
      depth: 2,
      limit: 1,
    })

    const doc = result.docs[0]
    if (!doc) {
      return Response.json({ verified: false, error: 'Credential not found' }, { status: 404 })
    }

    const checks: Array<{ id: string; name: string; status: string; message: string }> = []

    // Revocation check
    if (doc.revoked) {
      checks.push({ id: 'revocation', name: 'Revocation', status: 'error', message: 'Credential has been revoked' })
      return Response.json({ verified: false, checks })
    }
    checks.push({ id: 'revocation', name: 'Revocation', status: 'success', message: 'Not revoked' })

    // Expiration check
    if (doc.expirationDate && new Date(doc.expirationDate) < new Date()) {
      checks.push({ id: 'expiration', name: 'Expiration', status: 'error', message: 'Credential has expired' })
      return Response.json({ verified: false, checks })
    }
    checks.push({ id: 'expiration', name: 'Expiration', status: 'success', message: 'Not expired' })

    // Signature check
    if (!doc.verifiableCredential) {
      checks.push({ id: 'signature', name: 'Signature', status: 'error', message: 'No signed document found' })
      return Response.json({ verified: false, checks })
    }

    const sigResult = await verifyCredentialJws(doc.verifiableCredential as Record<string, unknown>)
    checks.push(...sigResult.checks.filter(c => c.id === 'signature'))

    return Response.json({ verified: sigResult.verified, checks })
  },
}

/** POST /api/credentials/:id/revoke — revoke a credential (issuer or admin) */
export const revokeCredential: Endpoint = {
  path: '/:id/revoke',
  method: 'post',
  handler: async (req) => {
    if (!req.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const user = req.user as { role?: string }
    if (user.role !== 'admin' && user.role !== 'issuer') {
      return Response.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = req.routeParams as { id: string }

    const existing = await req.payload.findByID({
      collection: 'credentials',
      id,
      depth: 1,
    })

    if (existing.revoked) {
      return Response.json({ error: 'Credential is already revoked' }, { status: 400 })
    }

    await req.payload.update({
      collection: 'credentials',
      id,
      data: { revoked: true, revokedAt: new Date().toISOString() },
      context: { internal: true },
      req,
    })

    return Response.json({ success: true, message: 'Credential revoked' })
  },
}

/** POST /api/credentials/:id/resend-email — resend recipient notification */
export const resendCredentialEmail: Endpoint = {
  path: '/:id/resend-email',
  method: 'post',
  handler: async (req) => {
    if (!req.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = req.routeParams as { id: string }

    const doc = await req.payload.findByID({
      collection: 'credentials',
      id,
      depth: 1,
    })

    try {
      const { sendCredentialEmail } = await import('../lib/email/credential-issuance')
      await sendCredentialEmail(doc, req.payload)
      await req.payload.update({
        collection: 'credentials',
        id,
        data: { emailSent: true },
        context: { internal: true },
        req,
      })
      return Response.json({ success: true })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error'
      return Response.json({ error: `Failed to send email: ${msg}` }, { status: 500 })
    }
  },
}
