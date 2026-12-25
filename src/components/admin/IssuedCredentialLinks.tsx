import type { UIFieldServerProps } from 'payload'

/** Links from a one-time entry to its public certificate and credential record. */
export async function IssuedCredentialLinks({ data, req }: UIFieldServerProps) {
  if (!data?.id) return null

  const { docs } = await req.payload.find({
    collection: 'credentials',
    where: { oneTime: { equals: data.id } },
    limit: 1,
    depth: 0,
    req,
  })
  const credential = docs[0]
  if (!credential) return null

  return (
    <p className="issued-credential">
      <strong>{credential.revoked ? 'Revoked' : 'Issued'}</strong>
      <a href={`/credentials/${credential.uid}`} target="_blank" rel="noopener noreferrer">
        View certificate
      </a>
      <a href={`${req.payload.config.routes.admin}/collections/credentials/${credential.id}`}>
        Credential record
      </a>
    </p>
  )
}
