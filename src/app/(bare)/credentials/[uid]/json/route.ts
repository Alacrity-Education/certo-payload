import { getPayload } from 'payload'
import config from '@payload-config'

/**
 * GET /credentials/:uid/json
 *
 * Returns the signed OBv3 JSON-LD verifiable credential as a clean, shareable
 * URI that external verifiers can dereference. This sits next to the credential
 * page (`/credentials/:uid`), which is also the credential's own `id`.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ uid: string }> },
) {
  const { uid } = await params
  const payload = await getPayload({ config })

  const result = await payload.find({
    collection: 'credentials',
    where: { uid: { equals: uid } },
    depth: 2,
    limit: 1,
  })

  const doc = result.docs[0]
  if (!doc || !doc.verifiableCredential) {
    return Response.json({ error: 'Credential not found' }, { status: 404 })
  }

  return new Response(JSON.stringify(doc.verifiableCredential, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/ld+json',
      'Content-Disposition': `inline; filename="credential-${uid}.json"`,
      'Cache-Control': 'public, max-age=60',
    },
  })
}
