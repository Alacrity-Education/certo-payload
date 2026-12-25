import { ImageResponse } from 'next/og'
import { getPayload } from 'payload'
import config from '@payload-config'
import type { Profile } from '@/payload-types'
import { credentialContent } from '@/lib/credentials/content'

export const runtime = 'nodejs'

export async function GET(_req: Request, { params }: { params: Promise<{ uid: string }> }) {
  const { uid } = await params
  const payload = await getPayload({ config })

  const result = await payload.find({
    collection: 'credentials',
    where: { uid: { equals: uid } },
    depth: 3,
    limit: 1,
  })

  const doc = result.docs[0]
  if (!doc) {
    return new Response('Not found', { status: 404 })
  }

  const issuer = doc.issuer as Profile
  const achievement = credentialContent(doc)

  const achievementName = achievement?.name ?? doc.name ?? 'Digital Credential'
  const issuerName = issuer?.name ?? 'Unknown Issuer'
  const isValid = !doc.revoked && (!doc.expirationDate || new Date(doc.expirationDate) >= new Date())
  const statusLabel = doc.revoked ? 'Revoked' : isValid ? 'Valid' : 'Expired'
  const statusColor = doc.revoked ? '#ef4444' : isValid ? '#10b981' : '#f59e0b'

  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          height: '100%',
          backgroundColor: '#f0fdf4',
          padding: '60px',
          justifyContent: 'space-between',
        }}
      >
        {/* Top: badge label */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            backgroundColor: '#059669',
            color: 'white',
            padding: '6px 16px',
            borderRadius: 999,
            fontSize: 18,
            fontWeight: 600,
          }}>
            Open Badges 3.0
          </div>
        </div>

        {/* Center: achievement name */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ fontSize: 56, fontWeight: 800, color: '#064e3b', lineHeight: 1.1 }}>
            {achievementName}
          </div>
          <div style={{ display: 'flex', fontSize: 28, color: '#6b7280' }}>
            Issued by {issuerName}
          </div>
        </div>

        {/* Bottom: status + brand */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            backgroundColor: statusColor + '22',
            border: `2px solid ${statusColor}`,
            borderRadius: 12,
            padding: '8px 20px',
            fontSize: 22,
            fontWeight: 700,
            color: statusColor,
          }}>
            {/* Inline SVG: the bundled OG font has no ✓ glyph (renders as tofu). */}
            {statusLabel === 'Valid' && (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={statusColor} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6 9 17l-5-5" />
              </svg>
            )}
            {statusLabel}
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#059669' }}>
            Alacrity OpenBadges
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  )
}
