import React from 'react'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { requireAuth } from '@/lib/auth-utils'
import type { Achievement, Media, Profile } from '@/payload-types'
import { PrintTemplateEditor } from '@/components/dashboard/PrintTemplateEditor'

const PUBLIC_URL = process.env.PUBLIC_URL || 'http://localhost:3000'

function mediaUrl(field: unknown): string | null {
  if (!field) return null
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
  return { title: a ? `Print template: ${a.name} — Alacrity OpenBadges` : 'Print template — Alacrity OpenBadges' }
}

export default async function PrintSettingsPage({ params }: { params: Promise<{ id: string }> }) {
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
  const badgeImg = mediaUrl(achievement.image)
  const tmpl = achievement.printTemplate ?? {}
  const bgImageMedia = (tmpl.bgImage && typeof tmpl.bgImage === 'object') ? (tmpl.bgImage as Media) : null
  const bgImageUrl = mediaUrl(bgImageMedia)
  const bgImageId = bgImageMedia?.id ?? null
  const screenBgImageMedia = (tmpl.screenBgImage && typeof tmpl.screenBgImage === 'object') ? (tmpl.screenBgImage as Media) : null
  const screenBgImageUrl = mediaUrl(screenBgImageMedia)
  const screenBgImageId = screenBgImageMedia?.id ?? null

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex items-center gap-4">
        <a href="/dashboard/achievements" className="btn btn-ghost btn-sm btn-square" aria-label="Back">←</a>
        <div>
          <h1 className="text-2xl font-bold">Print template</h1>
          <p className="text-base-content/60 mt-0.5">{achievement.name}</p>
        </div>
      </div>

      <PrintTemplateEditor
        achievementId={achievement.id}
        achievementName={achievement.name}
        description={achievement.description ?? null}
        criteriaNarrative={achievement.criteria?.narrative ?? null}
        issuerName={issuer?.name ?? 'Issuer'}
        badgeImageUrl={badgeImg}
        initial={{
          bgImageId: bgImageId,
          bgImageUrl: bgImageUrl,
          bgColor: tmpl.bgColor ?? undefined,
          bgOpacity: tmpl.bgOpacity ?? undefined,
          accentColor: tmpl.accentColor ?? undefined,
          font: tmpl.font ?? undefined,
          borderStyle: tmpl.borderStyle ?? undefined,
          showQr: tmpl.showQr ?? undefined,
          screenBgImageId: screenBgImageId,
          screenBgImageUrl: screenBgImageUrl,
          screenBgOpacity: tmpl.screenBgOpacity ?? undefined,
        }}
      />
    </div>
  )
}
