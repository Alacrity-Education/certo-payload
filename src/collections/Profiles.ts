import type { CollectionConfig } from 'payload'
import type { User } from '../payload-types'
import { derivePublicKeyMultibase } from '../lib/credentials/keys'
import { profileKeysEndpoint, profileIssuerEndpoint } from '../endpoints/profile-keys'

export const Profiles: CollectionConfig = {
  slug: 'profiles',
  endpoints: [profileKeysEndpoint, profileIssuerEndpoint],
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'isIssuer', 'isRecipient', 'user'],
    description:
      'Profiles represent organisations (issuers) or individuals (recipients). ' +
      'To set up an issuer: create a User with role "Issuer", then create a Profile here, ' +
      'enable "Is issuer", and link it to that user account.',
  },
  access: {
    create: ({ req }) => Boolean(req.user),
    read: () => true,
    update: ({ req }) => {
      if (!req.user) return false
      const user = req.user as User
      if (user.role === 'admin') return true
      return { user: { equals: user.id } }
    },
    delete: ({ req }) => {
      const user = req.user as User | null
      return user?.role === 'admin'
    },
  },
  hooks: {
    afterChange: [
      async ({ doc, operation, req }) => {
        if (
          (operation === 'create' || operation === 'update') &&
          doc.isIssuer &&
          !doc.publicKeyMultibase
        ) {
          const publicKeyMultibase = await derivePublicKeyMultibase()
          await req.payload.update({
            collection: 'profiles',
            id: doc.id,
            data: { publicKeyMultibase },
            req,
            context: { internal: true },
          })
        }
      },
    ],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Identity',
          description: 'Basic information about this organisation or person.',
          fields: [
            {
              name: 'name',
              type: 'text',
              required: true,
              admin: {
                description: 'Full name of the organisation or person (shown on credentials).',
              },
            },
            {
              name: 'email',
              type: 'email',
              required: true,
              admin: {
                description: 'Contact email. For issuers this appears on issued credentials.',
              },
            },
            {
              name: 'url',
              type: 'text',
              admin: {
                description: 'Optional website URL for the organisation.',
                placeholder: 'https://example.com',
              },
            },
            {
              name: 'image',
              type: 'upload',
              relationTo: 'media',
              admin: {
                description: 'Logo or avatar shown on credential badges.',
              },
            },
          ],
        },
        {
          label: 'Issuer setup',
          description:
            'Enable this profile as a credential issuer. ' +
            'When "Is issuer" is checked, an Ed25519 signing key is automatically assigned ' +
            'and this profile can be linked to achievements and credentials.',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'isIssuer',
                  type: 'checkbox',
                  defaultValue: false,
                  admin: {
                    description:
                      'Grants issuer capabilities: can own achievements and sign credentials. ' +
                      'Checking this will auto-generate a signing key (see "Signing key" tab).',
                    width: '50%',
                  },
                },
                {
                  name: 'isRecipient',
                  type: 'checkbox',
                  defaultValue: true,
                  admin: {
                    description:
                      'Allows this profile to receive credentials. ' +
                      'Usually true for individuals, can be false for pure issuer organisations.',
                    width: '50%',
                  },
                },
              ],
            },
          ],
        },
        {
          label: 'Login accounts',
          description:
            'Link this profile to the user accounts that act on its behalf. ' +
            'An issuer (organisation) profile can be shared by several staff accounts: ' +
            'each of them issues credentials as this profile.',
          fields: [
            {
              name: 'user',
              label: 'Login accounts',
              type: 'relationship',
              relationTo: 'users',
              hasMany: true,
              admin: {
                description:
                  'The user accounts that issue as this profile. ' +
                  'At least one must be set for an issuer to use the dashboard. ' +
                  'Staff signing in with Authentik are added automatically to the profile ' +
                  'configured in AUTHENTIK_ISSUER_PROFILE_ID.',
              },
            },
          ],
        },
        {
          label: 'Signing key',
          description:
            'Ed25519 public key used to verify credentials signed by this issuer. ' +
            'This is populated automatically when "Is issuer" is enabled — you do not need to set it manually.',
          fields: [
            {
              name: 'publicKeyMultibase',
              type: 'text',
              admin: {
                readOnly: true,
                description:
                  'Auto-generated when "Is issuer" is enabled. ' +
                  'Embedded in every credential this issuer signs. ' +
                  'Do not edit manually.',
              },
            },
          ],
        },
      ],
    },
  ],
}
