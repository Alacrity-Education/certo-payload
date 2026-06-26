import type { CollectionConfig } from 'payload'
import type { User } from '../payload-types'

const isIssuerOrAdmin = ({ req }: { req: { user?: unknown } }) => {
  const user = req.user as User | null
  return user?.role === 'admin' || user?.role === 'issuer'
}

export const Achievements: CollectionConfig = {
  slug: 'achievements',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'achievementType', 'issuer', 'createdAt'],
    components: {
      edit: {
        beforeDocumentControls: [
          '/components/admin/ConfirmDeleteAchievement#ConfirmDeleteAchievement',
        ],
      },
    },
  },
  access: {
    create: isIssuerOrAdmin,
    read: () => true,
    update: ({ req }) => {
      if (!req.user) return false
      const user = req.user as User
      if (user.role === 'admin') return true
      return {
        'issuer.user': { equals: user.id },
      }
    },
    delete: ({ req }) => {
      if (!req.user) return false
      const user = req.user as User
      if (user.role === 'admin') return true
      return {
        'issuer.user': { equals: user.id },
      }
    },
  },
  hooks: {
    beforeDelete: [
      // Cascade: delete every credential issued from this achievement.
      async ({ req, id }) => {
        const { docs: deleted } = await req.payload.delete({
          collection: 'credentials',
          where: { achievement: { equals: id } },
          req,
          context: { cascadeFromAchievement: true },
        })

        if (deleted.length > 0) {
          req.payload.logger.info(
            `Cascade-deleted ${deleted.length} credential(s) for achievement ${id}`,
          )
        }
      },
    ],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'description',
      type: 'textarea',
      required: true,
    },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      required: true,
    },
    {
      name: 'criteria',
      type: 'group',
      fields: [
        {
          name: 'narrative',
          type: 'textarea',
          required: true,
        },
      ],
    },
    {
      name: 'achievementType',
      type: 'select',
      required: true,
      defaultValue: 'Badge',
      options: [
        { label: 'Badge', value: 'Badge' },
        { label: 'Certificate', value: 'Certificate' },
        { label: 'Diploma', value: 'Diploma' },
        { label: 'Course', value: 'Course' },
        { label: 'Workshop', value: 'Workshop' },
      ],
    },
    {
      name: 'tags',
      type: 'array',
      fields: [
        {
          name: 'tag',
          type: 'text',
        },
      ],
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
      name: 'printTemplate',
      type: 'group',
      label: 'Print Template',
      admin: {
        description: 'Customize the certificate printed from credentials using this achievement.',
      },
      fields: [
        {
          name: 'bgImage',
          type: 'upload',
          relationTo: 'media',
          required: false,
          label: 'Background image',
          admin: {
            description: 'Optional. Overrides background color when set.',
          },
        },
        {
          name: 'bgColor',
          type: 'text',
          label: 'Background color',
          defaultValue: '#ffffff',
          admin: { placeholder: '#ffffff', description: 'Used when no background image is set.' },
        },
        {
          name: 'accentColor',
          type: 'text',
          label: 'Accent / border color',
          defaultValue: '#6550a3',
          admin: { placeholder: '#6550a3' },
        },
        {
          name: 'font',
          type: 'select',
          label: 'Certificate font',
          defaultValue: 'Georgia, serif',
          options: [
            { label: 'Georgia (Serif)', value: 'Georgia, serif' },
            { label: 'Palatino (Elegant)', value: "'Palatino Linotype', Palatino, serif" },
            { label: 'Garamond (Classic)', value: 'Garamond, serif' },
            { label: 'Times New Roman (Traditional)', value: "'Times New Roman', Times, serif" },
            { label: 'Arial (Modern)', value: 'Arial, Helvetica, sans-serif' },
            { label: 'Helvetica (Clean)', value: "'Helvetica Neue', Helvetica, Arial, sans-serif" },
          ],
        },
        {
          name: 'borderStyle',
          type: 'select',
          label: 'Border style',
          defaultValue: 'solid',
          options: [
            { label: 'Solid', value: 'solid' },
            { label: 'Double', value: 'double' },
            { label: 'Dashed', value: 'dashed' },
            { label: 'None (disabled)', value: 'none' },
          ],
        },
        {
          name: 'bgOpacity',
          type: 'number',
          label: 'Background image opacity (%)',
          defaultValue: 100,
          min: 0,
          max: 100,
          admin: { description: 'Only applies when a background image is set.' },
        },
        {
          name: 'showQr',
          type: 'checkbox',
          label: 'Show QR code on certificate',
          defaultValue: true,
        },
        {
          name: 'screenBgImage',
          type: 'upload',
          relationTo: 'media',
          required: false,
          label: 'Page background image',
          admin: {
            description: 'Background shown on the credential view page (what the recipient sees in their browser). Leave empty for no background.',
          },
        },
        {
          name: 'screenBgOpacity',
          type: 'number',
          label: 'Page background opacity (%)',
          defaultValue: 20,
          min: 0,
          max: 100,
          admin: { description: 'Visibility of the background image on the credential page.' },
        },
      ],
    },
  ],
}
