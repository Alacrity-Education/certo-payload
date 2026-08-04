import { ImageResponse } from 'next/og'
import { getPayload } from 'payload'
import config from '@payload-config'
import QRCode from 'qrcode'
import type { Profile, Achievement, Media } from '@/payload-types'

export const runtime = 'nodejs'

const PUBLIC_URL = process.env.PUBLIC_URL || 'http://localhost:3000'
const INDIGO = '#241a63'
const INK = '#1f1a2e'
const MUTED = '#4b4560'

// A4 landscape at ~168 dpi — big enough to print crisply, small enough for satori.
const WIDTH = 2000
const HEIGHT = 1414

// Absolute URL for a media field, resolved against the request's own origin so
// satori can fetch it regardless of how PUBLIC_URL is configured.
function mediaUrl(field: unknown, origin: string): string | null {
  if (!field || typeof field !== 'object') return null
  const m = field as Media
  if (!m.url) return null
  return m.url.startsWith('http') ? m.url : origin + m.url
}

/**
 * Returns the AirBox certificate as a single A4-landscape PNG. Used by the
 * "Get printed version" action so printing is a reliable image download rather
 * than the browser's print engine (which scales the badge/layout awkwardly on
 * mobile).
 */
export async function GET(req: Request, { params }: { params: Promise<{ uid: string }> }) {
  const { uid } = await params
  const origin = new URL(req.url).origin
  const payload = await getPayload({ config })

  const result = await payload.find({
    collection: 'credentials',
    where: { uid: { equals: uid } },
    depth: 3,
    limit: 1,
  })
  const doc = result.docs[0]
  if (!doc) return new Response('Not found', { status: 404 })

  const issuer = doc.issuer as Profile
  const recipient = doc.recipient as Profile
  const achievement = doc.achievement as Achievement
  const badgeUrl = mediaUrl(achievement?.image, origin)

  const issuanceDateLabel = new Date(doc.issuanceDate).toLocaleDateString(undefined, { dateStyle: 'long' })
  const revoked = doc.revoked ?? false
  const expired = !!doc.expirationDate && new Date(doc.expirationDate) < new Date()
  const statusLabel = revoked ? 'Revoked' : expired ? 'Expired' : 'Valid'

  const qrDataUrl = await QRCode.toDataURL(`${PUBLIC_URL}/credentials/${uid}/verify`, {
    width: 240,
    margin: 1,
  })

  const bgUrl = `${origin}/api/media/file/print.png`

  const foot = (label: string, value: string, upper = false) => (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ fontSize: 17, fontWeight: 700, color: INK }}>{label}</div>
      <div style={{ fontSize: 19, color: MUTED, marginTop: 4, textTransform: upper ? 'uppercase' : 'none' }}>
        {value}
      </div>
    </div>
  )

  return new ImageResponse(
    (
      <div style={{ position: 'relative', display: 'flex', width: '100%', height: '100%', backgroundColor: '#ffffff' }}>
        {/* Pre-composed A4 background (circuit + ring + bird + logo) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={bgUrl} width={WIDTH} height={HEIGHT} style={{ position: 'absolute', top: 0, left: 0, width: WIDTH, height: HEIGHT }} />

        {/* Text laid out inside the ring */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: WIDTH,
            height: HEIGHT,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '120px 220px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', maxWidth: 1120 }}>
            {badgeUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={badgeUrl} width={190} height={190} style={{ objectFit: 'contain' }} />
            )}
            <div style={{ marginTop: 24, fontSize: 34, fontWeight: 800, letterSpacing: 2, textTransform: 'uppercase', color: INDIGO }}>
              Certificate of Achievement
            </div>
            <div style={{ marginTop: 42, fontSize: 46, letterSpacing: 1, textTransform: 'uppercase', color: INK, textAlign: 'center' }}>
              {recipient?.name ?? ''}
            </div>
            <div style={{ marginTop: 34, fontSize: 30, fontWeight: 800, letterSpacing: 1, textTransform: 'uppercase', color: INDIGO, textAlign: 'center' }}>
              {achievement?.name ?? doc.name}
            </div>
            {achievement?.criteria?.narrative && (
              <div style={{ marginTop: 34, fontSize: 19, lineHeight: 1.5, color: INK, textAlign: 'center', maxWidth: 980 }}>
                {`Criteria: ${achievement.criteria.narrative}`}
              </div>
            )}
            <div style={{ display: 'flex', marginTop: 66, gap: 80 }}>
              {foot('Issued by', issuer?.name ?? '—')}
              {foot('Date', issuanceDateLabel)}
              {foot('Status', statusLabel, true)}
            </div>
          </div>
        </div>

        {/* Verify QR — bottom right */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qrDataUrl} width={120} height={120} style={{ position: 'absolute', bottom: 96, right: 120 }} />
      </div>
    ),
    { width: WIDTH, height: HEIGHT },
  )
}
