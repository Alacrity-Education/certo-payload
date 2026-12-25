import type { CollectionConfig, FieldAccess } from 'payload'
import type { Credential, User } from '../payload-types'
import { buildAndSignCredential } from '../lib/credentials/signing'
import { sendCredentialEmail } from '../lib/email/credential-issuance'
import { getCredentialByUid, verifyCredentialByUid, revokeCredential, resendCredentialEmail } from '../endpoints/credential-uid'

/** Who issued a credential is internal: staff see it, the public API does not. */
/**
 * Set once at issuance. Edits keep the stored values: the signed credential
 * covers them, and issuedBy is the audit trail of who issued it.
 */
const IMMUTABLE_FIELDS = [
  'verifiableCredential',
  'proof',
  'jws',
  'uid',
  'issuanceDate',
  'issuer',
  'recipient',
  'achievement',
  'oneTime',
  'issuedBy',
] as const

const staffOnly: FieldAccess = ({ req }) => {
  const role = (req.user as User | null)?.role
  return role === 'admin' || role === 'issuer'
}

export const Credentials: CollectionConfig = {
  slug: 'credentials',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'recipient', 'issuedBy', 'issuanceDate', 'revoked'],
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
      async ({ data, operation, originalDoc, req }) => {
        // Allow internal signing flow to bypass immutability guard
        if (req.context?.internal) return data

        if (operation === 'create') {
          if (!data.uid) {
            data.uid = crypto.randomUUID()
          }
          if (!data.issuanceDate) {
            data.issuanceDate = new Date().toISOString()
          }
          // Always the signed-in account; a value sent by the client is ignored.
          data.issuedBy = req.user?.collection === 'users' ? req.user.id : null
          if (!data.name && data.achievement) {
            const achievement = await req.payload.findByID({
              collection: 'achievements',
              id: data.achievement,
              req,
            })
            if (achievement?.name) data.name = achievement.name
          }
        }

        if (operation === 'update' && originalDoc) {
          // Put back the stored values. (Deleting them from data instead made
          // every edit fail validation, as the required fields went missing.)
          for (const field of IMMUTABLE_FIELDS) data[field] = originalDoc[field]
        }

        return data
      },
    ],
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation !== 'create') return

        try {
          const { verifiableCredential, proof, jws } = await buildAndSignCredential(doc, req.payload, req)

          await req.payload.update({
            collection: 'credentials',
            id: doc.id,
            data: { verifiableCredential, proof, jws, emailSent: false },
            req,
            context: { internal: true },
          })

          // Send notification email (best-effort)
          try {
            await sendCredentialEmail(doc, req.payload, req)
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
      name: 'issuedBy',
      label: 'Issued by',
      type: 'relationship',
      relationTo: 'users',
      // Set by the beforeChange hook from the signed-in account; never editable.
      access: {
        read: staffOnly,
        create: () => false,
        update: () => false,
      },
      admin: {
        readOnly: true,
        position: 'sidebar',
        description:
          'The account that issued this credential, recorded automatically. ' +
          'Empty for credentials issued before this was tracked.',
      },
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
      // Required, except on a one-time credential, which has its own text.
      validate: (value: unknown, { siblingData }: { siblingData: Partial<Credential> }) =>
        Boolean(value || siblingData.oneTime) || 'Select an achievement.',
    },
    {
      name: 'oneTime',
      label: 'One-time credential',
      type: 'relationship',
      relationTo: 'one-time-credentials',
      unique: true,
      // Set when a one-time credential is issued.
      access: { create: () => false, update: () => false },
      admin: {
        readOnly: true,
        condition: (data) => Boolean(data?.oneTime),
        description: 'The title, description and criteria are edited there.',
      },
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
