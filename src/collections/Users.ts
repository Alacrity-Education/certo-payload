import { APIError, type CollectionConfig } from 'payload'
import type { User } from '../payload-types'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'role', 'authentikSub', 'createdAt'],
    description:
      'User accounts for logging in to the admin panel and dashboard. ' +
      'Roles: "Admin" can manage all data; "Issuer" can create achievements and issue credentials; ' +
      '"Recipient" is a credential holder. ' +
      'Staff who sign in with Authentik get an account automatically, with their role synced from ' +
      'their Authentik groups on every sign-in. Accounts created here by hand use password login.',
  },
  auth: true,
  hooks: {
    // Runs for password login and for the auto-login after a password reset.
    // Authentik-managed accounts must sign in through Authentik so that their
    // role always reflects current Authentik group membership; password login
    // stays available only for local (break-glass) accounts.
    beforeLogin: [
      ({ user }) => {
        if ((user as User).authentikSub) {
          throw new APIError(
            'This account signs in with Authentik. Use "Sign in with Authentik" instead.',
            403,
            undefined,
            true,
          )
        }
        return user
      },
    ],
  },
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
    {
      name: 'authentikSub',
      label: 'Authentik ID',
      type: 'text',
      unique: true,
      index: true,
      // Set only by the Authentik sign-in callback (which uses overrideAccess).
      access: {
        create: () => false,
        update: () => false,
      },
      admin: {
        readOnly: true,
        position: 'sidebar',
        description:
          'Set automatically when this person first signs in with Authentik. ' +
          'Accounts with an Authentik ID cannot use password login.',
      },
    },
  ],
}
