import type { CollectionConfig } from 'payload'
import type { User } from '../payload-types'
import templateMeta from '../templates/manifest.meta'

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
      name: 'template',
      type: 'select',
      label: 'Credential template',
      defaultValue: templateMeta[0]?.id ?? 'classic',
      admin: {
        description:
          'The code-defined layout used to render this achievement\'s credential page and printed certificate. Templates live in src/templates/registry.',
      },
      options: templateMeta.map((t) => ({
        label: t.description ? `${t.name} — ${t.description}` : t.name,
        value: t.id,
      })),
    },
  ],
}
