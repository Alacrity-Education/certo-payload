import React from 'react'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { requireAuth } from '@/lib/auth-utils'
import type { Achievement, Media, Profile } from '@/payload-types'
import { TemplateSelector } from '@/components/dashboard/TemplateSelector'
import { DEFAULT_TEMPLATE_ID } from '@/templates/registry'

const PUBLIC_URL = process.env.PUBLIC_URL || 'http://localhost:3000'

function mediaUrl(field: unknown): string | null {
  if (!field || typeof field !== 'object') return null
  const m = field as Media
  if (!m.url) return null
  return m.url.startsWith('http') ? m.url : PUBLIC_URL + m.url
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const payload = await getPayload({ config })
  const result = await payload.find({
    collection: 'achievements',
    where: { id: { equals: Number(id) } },
    limit: 1,
    depth: 0,
  })
  const a = result.docs[0]
  return { title: a ? `Template: ${a.name} — Alacrity OpenBadges` : 'Credential template — Alacrity OpenBadges' }
}

export default async function TemplateSettingsPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAuth()
  const { id } = await params
  const achievementId = Number(id)

  const payload = await getPayload({ config })
  const result = await payload.find({
    collection: 'achievements',
    where: { id: { equals: achievementId } },
    depth: 2,
    limit: 1,
  })
  const achievement = result.docs[0] as Achievement | undefined
  if (!achievement) notFound()

  const issuer = achievement.issuer as Profile

  // Find an existing credential from this achievement so the user can preview
  // the real, print-ready page.
  const credResult = await payload.find({
    collection: 'credentials',
    where: { achievement: { equals: achievementId } },
    sort: '-createdAt',
    limit: 1,
    depth: 0,
  })
  const sampleCred = credResult.docs[0]
  const sampleCredentialUrl = sampleCred?.uid ? `/credentials/${sampleCred.uid}` : null

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex items-center gap-4">
        <a href="/dashboard/achievements" className="btn btn-ghost btn-sm btn-square" aria-label="Back">
          ←
        </a>
        <div>
          <h1 className="text-2xl font-bold">Credential template</h1>
          <p className="text-base-content/60 mt-0.5">{achievement.name}</p>
        </div>
      </div>

      <TemplateSelector
        achievementId={achievement.id}
        initialTemplateId={achievement.template ?? DEFAULT_TEMPLATE_ID}
        sample={{
          achievementName: achievement.name,
          description: achievement.description ?? null,
          criteriaNarrative: achievement.criteria?.narrative ?? null,
          achievementType: achievement.achievementType ?? null,
          badgeImageUrl: mediaUrl(achievement.image),
          issuerName: issuer?.name ?? 'Issuer',
          issuerImageUrl: mediaUrl(issuer?.image),
        }}
        sampleCredentialUrl={sampleCredentialUrl}
      />
    </div>
  )
}
