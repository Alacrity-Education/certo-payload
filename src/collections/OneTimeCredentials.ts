import { APIError, type CollectionConfig, type PayloadRequest } from 'payload'
import type { OneTimeCredential, User } from '../payload-types'
import { buildAndSignCredential } from '../lib/credentials/signing'
import templateMeta from '../templates/manifest.meta'

const isStaff = ({ req }: { req: PayloadRequest }) => {
  const role = (req.user as User | null)?.role
  return role === 'admin' || role === 'issuer'
}

/** The issuer profile the signed-in account issues as, if it has one. */
async function ownIssuerProfileId(req: PayloadRequest): Promise<number | undefined> {
  if (!req.user) return undefined
  const { docs } = await req.payload.find({
    collection: 'profiles',
    where: { and: [{ user: { equals: req.user.id } }, { isIssuer: { equals: true } }] },
    limit: 1,
    depth: 0,
    req,
  })
  return docs[0]?.id
}

const relationId = (value: number | { id: number }) => (typeof value === 'object' ? value.id : value)

/**
 * A credential written for one person, with its own title, description and
 * criteria, independent of any Achievement. Each entry has exactly one record
 * in `credentials` (its `oneTime` field points here), which carries the public
 * ID, signature and revocation like any other credential.
 */
export const OneTimeCredentials: CollectionConfig = {
  slug: 'one-time-credentials',
  // Duplicating would issue and email a second certificate at once.
  disableDuplicate: true,
  labels: { singular: 'One-time credential', plural: 'One-time credentials' },
  admin: {
    useAsTitle: 'recipientName',
    defaultColumns: ['recipientName', 'name', 'template', 'issuer', 'createdAt'],
    listSearchableFields: ['recipientName', 'recipientEmail', 'name'],
    description:
      'Certificates written for one person, such as volunteering. ' +
      'Saving a new entry issues the credential and emails it to the recipient.',
    components: {
      edit: { SaveButton: '/components/admin/OneTimeSaveButton#OneTimeSaveButton' },
    },
  },
  access: {
    create: isStaff,
    // Holds the recipient's email; the public sees the issued credential instead.
    read: isStaff,
    update: ({ req }) => {
      const user = req.user as User | null
      if (user?.role === 'admin') return true
      if (user?.role === 'issuer') return { 'issuer.user': { equals: user.id } }
      return false
    },
    // Issued credentials are revoked, not deleted.
    delete: () => false,
  },
  hooks: {
    beforeChange: [
      async ({ data, operation, originalDoc, req }) => {
        if (operation === 'create') {
          if ((req.user as User | null)?.role === 'issuer') {
            const issuer = await ownIssuerProfileId(req)
            if (!issuer) {
              throw new APIError('No issuer profile is linked to your account. Ask an admin to set one up.', 403, undefined, true)
            }
            data.issuer = issuer
          }
          return data
        }

        // Who issued it and to whom is fixed once issued.
        data.issuer = originalDoc.issuer
        data.recipientEmail = originalDoc.recipientEmail
        return data
      },
    ],
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation === 'create') await issue(doc, req)
        else await reissue(doc, req)
      },
    ],
  },
  fields: [
    {
      name: 'issued',
      type: 'ui',
      admin: { components: { Field: '/components/admin/IssuedCredentialLinks#IssuedCredentialLinks' } },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'recipientName',
          label: 'Recipient name',
          type: 'text',
          required: true,
          admin: { width: '50%', description: 'As it should appear on the certificate.' },
        },
        {
          name: 'recipientEmail',
          label: 'Recipient email',
          type: 'email',
          required: true,
          admin: { width: '50%', description: 'The certificate is sent here. Cannot be changed once issued.' },
        },
      ],
    },
    {
      name: 'name',
      label: 'Title',
      type: 'text',
      required: true,
      admin: {
        description:
          'What it is for. The Volunteer template prints it after "volunteered with Alacrity for", ' +
          'so name the project or activity.',
      },
    },
    {
      name: 'description',
      type: 'textarea',
      required: true,
      admin: { description: 'What this person did.', rows: 5 },
    },
    {
      name: 'criteria',
      type: 'group',
      label: false,
      admin: { hideGutter: true },
      fields: [
        {
          name: 'narrative',
          label: 'Criteria',
          type: 'textarea',
          required: true,
          admin: { description: 'How it was earned, such as the period, hours or type of work.', rows: 4 },
        },
      ],
    },
    {
      name: 'template',
      type: 'select',
      required: true,
      defaultValue: 'volunteer',
      options: templateMeta.map(({ id, name }) => ({ label: name, value: id })),
      admin: { position: 'sidebar', description: 'Layout of the certificate.' },
    },
    {
      name: 'achievementType',
      label: 'Type',
      type: 'select',
      required: true,
      defaultValue: 'Certificate',
      options: ['Badge', 'Certificate', 'Diploma', 'Course', 'Workshop'],
      admin: { position: 'sidebar' },
    },
    {
      name: 'issuer',
      type: 'relationship',
      relationTo: 'profiles',
      required: true,
      filterOptions: { isIssuer: { equals: true } },
      defaultValue: ({ req }: { req: PayloadRequest }) => ownIssuerProfileId(req),
      admin: { position: 'sidebar', description: 'Cannot be changed once issued.' },
    },
    {
      name: 'expirationDate',
      type: 'date',
      admin: { position: 'sidebar', description: 'Optional. Leave empty if it never expires.' },
    },
    {
      name: 'image',
      label: 'Badge image',
      type: 'upload',
      relationTo: 'media',
      admin: { position: 'sidebar', description: 'Optional. The Volunteer template does not show it.' },
    },
  ],
}

async function issue(doc: OneTimeCredential, req: PayloadRequest): Promise<void> {
  const { payload } = req
  const existing = await payload.find({
    collection: 'profiles',
    where: { email: { equals: doc.recipientEmail } },
    limit: 1,
    depth: 0,
    req,
  })
  const recipient =
    existing.docs[0] ??
    (await payload.create({
      collection: 'profiles',
      data: { name: doc.recipientName, email: doc.recipientEmail, isRecipient: true, isIssuer: false },
      req,
    }))

  // The Credentials hooks sign it, email it and record who issued it.
  await payload.create({
    collection: 'credentials',
    draft: false,
    data: {
      name: doc.name,
      issuanceDate: new Date().toISOString(),
      expirationDate: doc.expirationDate,
      oneTime: doc.id,
      issuer: relationId(doc.issuer),
      recipient: recipient.id,
    },
    req,
  })
}

/** Signs the edited text again, under the same credential ID and issue date. */
async function reissue(doc: OneTimeCredential, req: PayloadRequest): Promise<void> {
  const { docs } = await req.payload.find({
    collection: 'credentials',
    where: { oneTime: { equals: doc.id } },
    limit: 1,
    depth: 0,
    req,
  })
  const credential = docs[0]
  if (!credential) return
  if (credential.revoked) {
    throw new APIError('This credential was revoked, so it can no longer be edited.', 400, undefined, true)
  }

  const changes = { name: doc.name, expirationDate: doc.expirationDate ?? null }
  const signed = await buildAndSignCredential({ ...credential, ...changes }, req.payload, req)
  await req.payload.update({
    collection: 'credentials',
    id: credential.id,
    data: { ...changes, ...signed },
    context: { internal: true },
    req,
  })
}
