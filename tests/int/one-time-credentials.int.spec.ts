import { getPayload, type Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'
import config from '@/payload.config'
import { verifyCredentialJws } from '@/lib/credentials/signing'

let payload: Payload

async function issuedCredential(oneTimeId: number) {
  const { docs } = await payload.find({
    collection: 'credentials',
    where: { oneTime: { equals: oneTimeId } },
    depth: 0,
  })
  expect(docs).toHaveLength(1)
  return docs[0]
}

const signedAchievement = (vc: unknown) =>
  (vc as { credentialSubject: { achievement: { description: string; criteria: { narrative: string } } } })
    .credentialSubject.achievement

describe.skipIf(!process.env.ED25519_PRIVATE_KEY_PKCS8)('one-time credentials', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })

  it('issues, re-signs on edit and refuses edits once revoked', async () => {
    const issuer = await payload.create({
      collection: 'profiles',
      data: { name: 'Test issuer', email: 'one-time-issuer@example.com', isIssuer: true },
    })
    const entry = await payload.create({
      collection: 'one-time-credentials',
      data: {
        recipientName: 'Ana Test',
        recipientEmail: 'one-time-recipient@example.com',
        name: 'Beach cleanup',
        description: 'Collected waste.',
        criteria: { narrative: '10 hours.' },
        template: 'volunteer',
        achievementType: 'Certificate',
        issuer: issuer.id,
      },
    })

    const first = await issuedCredential(entry.id)
    expect(first.achievement ?? null).toBeNull()
    expect(signedAchievement(first.verifiableCredential).description).toBe('Collected waste.')
    expect((await verifyCredentialJws(first.verifiableCredential as Record<string, unknown>)).verified).toBe(true)

    await payload.update({
      collection: 'one-time-credentials',
      id: entry.id,
      data: { description: 'Led a team.', recipientEmail: 'someone-else@example.com' },
    })
    const second = await issuedCredential(entry.id)
    expect(second.uid).toBe(first.uid)
    expect(second.issuanceDate).toBe(first.issuanceDate)
    expect(signedAchievement(second.verifiableCredential)).toMatchObject({
      description: 'Led a team.',
      criteria: { narrative: '10 hours.' },
    })
    expect((await verifyCredentialJws(second.verifiableCredential as Record<string, unknown>)).verified).toBe(true)
    const kept = await payload.findByID({ collection: 'one-time-credentials', id: entry.id })
    expect(kept.recipientEmail).toBe('one-time-recipient@example.com')

    await payload.update({ collection: 'credentials', id: second.id, data: { revoked: true }, context: { internal: true } })
    await expect(
      payload.update({ collection: 'one-time-credentials', id: entry.id, data: { description: 'Too late.' } }),
    ).rejects.toThrow(/revoked/)
  })

  it('still requires an achievement on an ordinary credential', async () => {
    const { docs } = await payload.find({ collection: 'profiles', limit: 1 })
    await expect(
      payload.create({
        collection: 'credentials',
        draft: false,
        data: { name: 'x', issuanceDate: new Date().toISOString(), issuer: docs[0].id, recipient: docs[0].id },
      }),
    ).rejects.toThrow()
  })

  it('hides entries from the public', async () => {
    await expect(
      payload.find({ collection: 'one-time-credentials', overrideAccess: false }),
    ).rejects.toThrow()
  })
})
