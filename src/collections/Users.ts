import type { CollectionConfig } from 'payload'
import type { User } from '../payload-types'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'role', 'createdAt'],
    description:
      'User accounts for logging in to the admin panel and dashboard. ' +
      'Roles: "Admin" can manage all data; "Issuer" can create achievements and issue credentials; ' +
      '"Recipient" is a credential holder. ' +
      'After creating a user, go to Profiles → Add New to create their issuer profile and link it back here.',
  },
  auth: true,
  access: {
    create: ({ req }) => {
      const user = req.user as User | null
      return user?.role === 'admin'
    },
    read: ({ req }) => {
      if (!req.user) return false
      const user = req.user as User
      if (user.role === 'admin') return true
      return { id: { equals: user.id } }
    },
    update: ({ req }) => {
      if (!req.user) return false
      const user = req.user as User
      if (user.role === 'admin') return true
      return { id: { equals: user.id } }
    },
    delete: ({ req }) => {
      const user = req.user as User | null
      return user?.role === 'admin'
    },
  },
  fields: [
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'recipient',
      saveToJWT: true,
      options: [
        { label: 'Admin', value: 'admin' },
        { label: 'Issuer', value: 'issuer' },
        { label: 'Recipient', value: 'recipient' },
      ],
      admin: {
        description:
          'Admin: full access to all data and settings. ' +
          'Issuer: can manage achievements and issue credentials via the dashboard. ' +
          'Recipient: can receive credentials (no dashboard access).',
      },
    },
    {
      name: 'profile',
      type: 'relationship',
      relationTo: 'profiles',
      hasMany: false,
      admin: {
        description:
          'The Profile linked to this account. ' +
          'For issuers, the profile must have "Is issuer" enabled. ' +
          'You can also set this from the Profile side (Profiles → Login account tab).',
      },
    },
  ],
}
