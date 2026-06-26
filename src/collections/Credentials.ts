import type { CollectionConfig } from 'payload'
import type { User } from '../payload-types'
import { buildAndSignCredential } from '../lib/credentials/signing'
import { sendCredentialEmail } from '../lib/email/credential-issuance'
import { getCredentialByUid, verifyCredentialByUid, revokeCredential, resendCredentialEmail } from '../endpoints/credential-uid'

export const Credentials: CollectionConfig = {
  slug: 'credentials',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'issuer', 'recipient', 'issuanceDate', 'revoked'],
  },
  endpoints: [getCredentialByUid, verifyCredentialByUid, revokeCredential, resendCredentialEmail],
  access: {
    create: ({ req }) => {
      const user = req.user as User | null
      return user?.role === 'admin' || user?.role === 'issuer'
    },
    read: () => true,
    update: ({ req }) => {
      const user = req.user as User | null
      return user?.role === 'admin'
    },
    delete: () => false,
  },
  hooks: {
    beforeChange: [
      async ({ data, operation, req }) => {
        // Allow internal signing flow to bypass immutability guard
        if (req.context?.internal) return data

        if (operation === 'create') {
          if (!data.uid) {
            data.uid = crypto.randomUUID()
          }
          if (!data.issuanceDate) {
            data.issuanceDate = new Date().toISOString()
          }
          if (!data.name && data.achievement) {
            const achievement = await req.payload.findByID({
              collection: 'achievements',
              id: data.achievement,
              req,
            })
            if (achievement?.name) data.name = achievement.name
          }
        }

        if (operation === 'update') {
          // Strip immutable fields on external updates
          delete data.verifiableCredential
          delete data.proof
          delete data.jws
          delete data.uid
          delete data.issuanceDate
          delete data.issuer
          delete data.recipient
          delete data.achievement
        }

        return data
      },
    ],
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation !== 'create') return

        try {
          const { verifiableCredential, proof, jws } = await buildAndSignCredential(doc, req.payload)

          await req.payload.update({
            collection: 'credentials',
            id: doc.id,
            data: { verifiableCredential, proof, jws, emailSent: false },
            req,
            context: { internal: true },
          })

          // Send notification email (best-effort)
          try {
            await sendCredentialEmail(doc, req.payload)
            await req.payload.update({
              collection: 'credentials',
              id: doc.id,
              data: { emailSent: true },
              req,
              context: { internal: true },
            })
          } catch (emailErr) {
            req.payload.logger.error({ err: emailErr }, 'Failed to send credential notification email')
          }
        } catch (err) {
          req.payload.logger.error({ err }, 'Failed to sign credential')
        }
      },
    ],
    beforeDelete: [
      async ({ req }) => {
        // Allow deletion when cascading from an achievement deletion.
        if (req.context?.cascadeFromAchievement) return

        const user = req.user as User | null
        if (user?.role !== 'admin') {
          throw new Error('Credentials cannot be deleted. Use revocation instead.')
        }
        req.payload.logger.warn('Admin is deleting a credential — consider revocation instead.')
      },
    ],
  },
  fields: [
    {
      name: 'uid',
      type: 'text',
      unique: true,
      index: true,
      admin: {
        readOnly: true,
        description: 'Auto-generated UUID. Used as the public credential identifier.',
      },
    },
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'issuanceDate',
      type: 'date',
      required: true,
      admin: {
        date: { pickerAppearance: 'dayAndTime' },
        readOnly: true,
      },
    },
    {
      name: 'expirationDate',
      type: 'date',
      admin: {
        date: { pickerAppearance: 'dayAndTime' },
      },
    },
    {
      name: 'revoked',
      type: 'checkbox',
      defaultValue: false,
    },
    {
      name: 'revokedAt',
      type: 'date',
      admin: {
        readOnly: true,
      },
    },
    {
      name: 'issuer',
      type: 'relationship',
      relationTo: 'profiles',
      required: true,
      filterOptions: {
        isIssuer: { equals: true },
      },
    },
    {
      name: 'recipient',
      type: 'relationship',
      relationTo: 'profiles',
      required: true,
    },
    {
      name: 'recipientDid',
      type: 'text',
      admin: {
        description: 'Optional DID or URL override for credentialSubject.id',
      },
    },
    {
      name: 'achievement',
      type: 'relationship',
      relationTo: 'achievements',
      required: true,
    },
    {
      name: 'verifiableCredential',
      type: 'json',
      admin: {
        readOnly: true,
        description: 'Full signed OBv3 JSON-LD document. Auto-populated on create.',
      },
    },
    {
      name: 'proof',
      type: 'json',
      admin: {
        readOnly: true,
      },
    },
    {
      name: 'jws',
      type: 'text',
      admin: {
        readOnly: true,
      },
    },
    {
      name: 'emailSent',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        readOnly: true,
      },
    },
  ],
}
