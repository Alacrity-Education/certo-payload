import React from 'react'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import type { Metadata } from 'next'
import type { Profile, Achievement, Media } from '@/payload-types'
import { CredentialBadge } from '@/components/badge/CredentialBadge'
import { PrintButton } from '@/components/credential/PrintButton'
import { CopyLinkButton } from '@/components/credential/CopyLinkButton'
import QRCode from 'qrcode'

const PUBLIC_URL = process.env.PUBLIC_URL || 'http://localhost:3000'

function mediaUrl(field: unknown): string | null {
  if (!field) return null
  const m = field as Media
  if (!m.url) return null
  return m.url.startsWith('http') ? m.url : PUBLIC_URL + m.url
}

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
  const achievement = doc.achievement as Achievement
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

  const issuer = doc.issuer as Profile
  const recipient = doc.recipient as Profile
  const achievement = doc.achievement as Achievement
  const issuanceDate = new Date(doc.issuanceDate).toLocaleDateString(undefined, { dateStyle: 'long' })
  const expirationDate = doc.expirationDate
    ? new Date(doc.expirationDate).toLocaleDateString(undefined, { dateStyle: 'long' })
    : null
  const revoked = doc.revoked ?? false
  const expired = !!doc.expirationDate && new Date(doc.expirationDate) < new Date()
  const statusLabel = revoked ? 'Revoked' : expired ? 'Expired' : 'Valid'
  const badgeImg = mediaUrl(achievement?.image)

  // Print template
  const pt = achievement?.printTemplate ?? {}
  const ptBgImageMedia = pt.bgImage && typeof pt.bgImage === 'object' ? (pt.bgImage as Media) : null
  const ptBgImageUrl = mediaUrl(ptBgImageMedia)
  const ptBgColor = pt.bgColor || '#ffffff'
  const ptBgOpacity = (pt.bgOpacity ?? 100) / 100
  const ptAccentColor = pt.accentColor || '#6550a3'
  const ptFont = pt.font || 'Georgia, serif'
  const ptBorder =
    !pt.borderStyle || pt.borderStyle === 'solid'
      ? `3px solid ${ptAccentColor}`
      : pt.borderStyle === 'none'
        ? 'none'
        : `3px ${pt.borderStyle} ${ptAccentColor}`
  const ptShowQr = pt.showQr !== false // default true

  // Generate QR code as data URL (points to verify page)
  const verifyUrl = `${PUBLIC_URL}/credentials/${uid}/verify`
  const qrDataUrl = ptShowQr
    ? await QRCode.toDataURL(verifyUrl, { width: 80, margin: 1, color: { dark: '#1a1a2e', light: '#ffffff00' } })
    : null

  const onDark = !!ptBgImageUrl

  // Screen background
  const ptScreenBgImageMedia = pt.screenBgImage && typeof pt.screenBgImage === 'object' ? (pt.screenBgImage as Media) : null
  const ptScreenBgImageUrl = mediaUrl(ptScreenBgImageMedia)
  const ptScreenBgOpacity = (pt.screenBgOpacity ?? 20) / 100

  // Derive a short signing algorithm label from the proof
  const proofType = (doc.proof as Record<string, unknown> | null)?.type as string | undefined
  const signingLabel = proofType
    ? proofType.replace('Signature2020', '').replace('Signature2018', '').replace('Proof', '') + ' signed'
    : null

  return (
    <>
      {/* ── Page background (screen only) ──────────────────── */}
      {ptScreenBgImageUrl && (
        <div
          className="fixed inset-0 pointer-events-none no-print"
          style={{
            backgroundImage: `url(${ptScreenBgImageUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            opacity: ptScreenBgOpacity,
          }}
        />
      )}

      {/* ── Screen view ────────────────────────────────────── */}
      <main className="relative max-w-2xl mx-auto px-4 py-30 no-print">
        <CredentialBadge
          badgeImageUrl={badgeImg}
          achievementName={achievement?.name ?? doc.name}
          description={achievement?.description ?? null}
          criteriaNarrative={achievement?.criteria?.narrative ?? null}
          issuerName={issuer?.name ?? 'Unknown issuer'}
          issuerImageUrl={mediaUrl(issuer?.image)}
          issuerUrl={issuer?.url ?? null}
          recipientName={recipient?.name ?? 'Unknown recipient'}
          issuanceDate={doc.issuanceDate}
          expirationDate={doc.expirationDate ?? null}
          revoked={revoked}
          uid={uid}
        />
        <div className="flex justify-center mt-8 gap-3 flex-wrap no-print">
          <PrintButton />
          <CopyLinkButton />
          <a href={`/credentials/${uid}/verify`} className="btn btn-outline btn-sm gap-2">
            🔍 Verify
          </a>
          <a
            href={`/credentials/${uid}/json`}
            download={`credential-${uid}.json`}
            className="btn btn-outline btn-sm gap-2"
          >
            ⬇ Download JSON
          </a>
          <CopyLinkButton
            path={`/credentials/${uid}/json`}
            label="📋 Copy JSON link"
            copiedLabel="✓ JSON link copied!"
          />
        </div>
      </main>

      {/* ── Print view ─────────────────────────────────────── */}
      <div className="print-show print-certificate">
        <style>{`
          @media print {
            @page { size: A4 landscape; margin: 15mm; }
          }
        `}</style>
        <div
          style={{
            fontFamily: ptFont,
            width: '100%',
            minHeight: '180mm',
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            background: ptBgImageUrl ? undefined : ptBgColor,
            border: ptBorder,
            borderRadius: '8px',
            padding: '40px 60px',
            gap: '14px',
            color: onDark ? '#fff' : '#1a1a2e',
            overflow: 'hidden',
          }}
        >
          {/* Background image layer with configurable opacity */}
          {ptBgImageUrl && (
            <div style={{
              position: 'absolute', inset: 0,
              backgroundImage: `url(${ptBgImageUrl})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              opacity: ptBgOpacity,
              zIndex: 0,
            }} />
          )}

          {/* Branding — top right corner */}
          <div style={{
            position: 'absolute',
            top: 16,
            right: 20,
            textAlign: 'right',
            zIndex: 2,
            lineHeight: 1.4,
          }}>
            <div style={{
              fontSize: 8,
              fontWeight: 700,
              letterSpacing: 1.5,
              textTransform: 'uppercase',
              color: onDark ? 'rgba(255,255,255,0.75)' : ptAccentColor,
              fontFamily: 'sans-serif',
            }}>
              Alacrity OpenBadges
            </div>
            <div style={{
              fontSize: 7,
              letterSpacing: 1,
              color: onDark ? 'rgba(255,255,255,0.5)' : '#999',
              fontFamily: 'sans-serif',
            }}>
              OBv3.0
            </div>
          </div>

          {/* Certificate body */}
          <div style={{ position: 'relative', zIndex: 1, display: 'contents' }}>
            <div style={{
              fontSize: 11,
              letterSpacing: 2,
              textTransform: 'uppercase',
              fontFamily: 'sans-serif',
              color: onDark ? 'rgba(255,255,255,0.7)' : '#666',
              marginTop: 8,
            }}>
              Certificate of Achievement
            </div>

            <div style={{ fontSize: 12, color: onDark ? 'rgba(255,255,255,0.65)' : '#888', fontStyle: 'italic' }}>
              This is to certify that
            </div>

            <div style={{ fontSize: 34, fontWeight: 'bold', color: onDark ? '#fff' : ptAccentColor, margin: '2px 0' }}>
              {recipient?.name ?? 'Unknown'}
            </div>

            <div style={{ fontSize: 12, color: onDark ? 'rgba(255,255,255,0.65)' : '#888', fontStyle: 'italic' }}>
              has earned the credential
            </div>

            <div style={{ fontSize: 24, fontWeight: 'bold', margin: '2px 0' }}>
              {achievement?.name ?? doc.name}
            </div>

            {badgeImg && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={badgeImg} alt="" style={{ width: 72, height: 72, objectFit: 'contain', margin: '6px 0' }} />
            )}

            {achievement?.description && (
              <div style={{
                fontSize: 12,
                lineHeight: 1.5,
                maxWidth: '75%',
                color: onDark ? 'rgba(255,255,255,0.8)' : '#444',
                whiteSpace: 'pre-line',
              }}>
                {achievement.description}
              </div>
            )}

            {achievement?.criteria?.narrative && (
              <div style={{
                fontSize: 10,
                lineHeight: 1.5,
                maxWidth: '75%',
                fontFamily: 'sans-serif',
                color: onDark ? 'rgba(255,255,255,0.7)' : '#666',
                whiteSpace: 'pre-line',
              }}>
                <strong style={{ textTransform: 'uppercase', letterSpacing: 1 }}>Criteria: </strong>
                {achievement.criteria.narrative}
              </div>
            )}

            <div style={{
              display: 'flex',
              gap: 40,
              fontSize: 11,
              color: onDark ? 'rgba(255,255,255,0.75)' : '#555',
              marginTop: 8,
              fontFamily: 'sans-serif',
            }}>
              <div><strong>Issued by</strong><br />{issuer?.name ?? '—'}</div>
              <div><strong>Date</strong><br />{issuanceDate}</div>
              {expirationDate && <div><strong>Expires</strong><br />{expirationDate}</div>}
              <div><strong>Status</strong><br />{statusLabel}</div>
            </div>
          </div>

          {/* QR code — bottom right */}
          {qrDataUrl && (
            <div style={{
              position: 'absolute',
              bottom: 16,
              right: 20,
              zIndex: 2,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 3,
            }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrDataUrl}
                alt="Verify credential"
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 4,
                  background: '#fff',
                  padding: 3,
                  display: 'block',
                }}
              />
              <span style={{
                fontSize: 6,
                color: onDark ? 'rgba(255,255,255,0.5)' : '#aaa',
                fontFamily: 'monospace',
              }}>
                Scan to verify
              </span>
              {signingLabel && (
                <span style={{
                  fontSize: 6,
                  color: onDark ? 'rgba(255,255,255,0.4)' : '#bbb',
                  fontFamily: 'monospace',
                  letterSpacing: 0.5,
                }}>
                  {signingLabel}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
