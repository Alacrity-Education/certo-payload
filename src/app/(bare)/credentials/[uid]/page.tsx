import React from 'react'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import type { Metadata } from 'next'
import type { Profile } from '@/payload-types'
import { credentialContent } from '@/lib/credentials/content'
import { buildCredentialView } from '@/templates/build-view'
import { getTemplate } from '@/templates/registry'

const PUBLIC_URL = process.env.PUBLIC_URL || 'http://localhost:3000'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ uid: string }>
}): Promise<Metadata> {
  const { uid } = await params
  const payload = await getPayload({ config })
  const result = await payload.find({
    collection: 'credentials',
    where: { uid: { equals: uid } },
    depth: 3,
    limit: 1,
  })
  const doc = result.docs[0]
  if (!doc) return { title: 'Credential not found' }
  const issuer = doc.issuer as Profile
  const achievement = credentialContent(doc)
  return {
    title: achievement?.name ?? doc.name,
    description: `Issued by ${issuer?.name ?? 'Unknown'}`,
    openGraph: {
      title: achievement?.name ?? doc.name,
      description: `Issued by ${issuer?.name ?? 'Unknown'}`,
      images: [`${PUBLIC_URL}/api/og/credential/${uid}`],
    },
    twitter: {
      card: 'summary_large_image',
      title: achievement?.name ?? doc.name,
      images: [`${PUBLIC_URL}/api/og/credential/${uid}`],
    },
  }
}

export default async function CredentialPage({ params }: { params: Promise<{ uid: string }> }) {
  const { uid } = await params
  const payload = await getPayload({ config })

  const result = await payload.find({
    collection: 'credentials',
    where: { uid: { equals: uid } },
    depth: 3,
    limit: 1,
  })
  const doc = result.docs[0]
  if (!doc) notFound()

  const achievement = credentialContent(doc)
  const view = await buildCredentialView(doc)
  const template = getTemplate(achievement?.template)

  return (
    <>
      {/* ── Screen view (chosen template owns its own actions) ── */}
      <main className="relative no-print">
        <template.Page view={view} />
      </main>

      {/* ── Print view (chosen template) ──────────────────────── */}
      <div className="print-show">
        <template.Print view={view} />
      </div>
    </>
  )
}
