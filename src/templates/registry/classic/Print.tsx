import React from 'react'
import type { CredentialView } from '@/templates/types'

/** Fixed styling for the classic certificate (was previously editable knobs). */
const ACCENT = '#6550a3'
const FONT = 'Georgia, serif'

/**
 * Classic print certificate — A4 landscape, centered layout with a solid
 * accent border, branding in the top-right and a verify QR in the bottom-right.
 */
export function ClassicPrint({ view }: { view: CredentialView }) {
  const { achievement, issuer, recipient } = view

  return (
    <div className="print-certificate">
      <style>{`
        @media print {
          @page { size: A4 landscape; margin: 15mm; }
        }
      `}</style>
      <div
        style={{
          fontFamily: FONT,
          width: '100%',
          minHeight: '180mm',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          background: '#ffffff',
          border: `3px solid ${ACCENT}`,
          borderRadius: '8px',
          padding: '40px 60px',
          gap: '14px',
          color: '#1a1a2e',
          overflow: 'hidden',
        }}
      >
        {/* Branding — top right corner */}
        <div style={{ position: 'absolute', top: 16, right: 20, textAlign: 'right', lineHeight: 1.4 }}>
          <div
            style={{
              fontSize: 8,
              fontWeight: 700,
              letterSpacing: 1.5,
              textTransform: 'uppercase',
              color: ACCENT,
              fontFamily: 'sans-serif',
            }}
          >
            Alacrity OpenBadges
          </div>
          <div style={{ fontSize: 7, letterSpacing: 1, color: '#999', fontFamily: 'sans-serif' }}>OBv3.0</div>
        </div>

        {/* Certificate body */}
        <div style={{ fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', fontFamily: 'sans-serif', color: '#666', marginTop: 8 }}>
          Certificate of Achievement
        </div>
        <div style={{ fontSize: 12, color: '#888', fontStyle: 'italic' }}>This is to certify that</div>
        <div style={{ fontSize: 34, fontWeight: 'bold', color: ACCENT, margin: '2px 0' }}>{recipient.name}</div>
        <div style={{ fontSize: 12, color: '#888', fontStyle: 'italic' }}>has earned the credential</div>
        <div style={{ fontSize: 24, fontWeight: 'bold', margin: '2px 0' }}>{achievement.name}</div>

        {achievement.badgeImageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={achievement.badgeImageUrl} alt="" style={{ width: 72, height: 72, objectFit: 'contain', margin: '6px 0' }} />
        )}

        {achievement.description && (
          <div style={{ fontSize: 12, lineHeight: 1.5, maxWidth: '75%', color: '#444', whiteSpace: 'pre-line' }}>
            {achievement.description}
          </div>
        )}

        {achievement.criteriaNarrative && (
          <div style={{ fontSize: 10, lineHeight: 1.5, maxWidth: '75%', fontFamily: 'sans-serif', color: '#666', whiteSpace: 'pre-line' }}>
            <strong style={{ textTransform: 'uppercase', letterSpacing: 1 }}>Criteria: </strong>
            {achievement.criteriaNarrative}
          </div>
        )}

        <div style={{ display: 'flex', gap: 40, fontSize: 11, color: '#555', marginTop: 8, fontFamily: 'sans-serif' }}>
          <div>
            <strong>Issued by</strong>
            <br />
            {issuer.name}
          </div>
          <div>
            <strong>Date</strong>
            <br />
            {view.issuanceDateLabel}
          </div>
          {view.expirationDateLabel && (
            <div>
              <strong>Expires</strong>
              <br />
              {view.expirationDateLabel}
            </div>
          )}
          <div>
            <strong>Status</strong>
            <br />
            {view.statusLabel}
          </div>
        </div>

        {/* QR code — bottom right */}
        {view.qrDataUrl && (
          <div style={{ position: 'absolute', bottom: 16, right: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={view.qrDataUrl} alt="Verify credential" style={{ width: 52, height: 52, borderRadius: 4, background: '#fff', padding: 3, display: 'block' }} />
            <span style={{ fontSize: 6, color: '#aaa', fontFamily: 'monospace' }}>Scan to verify</span>
            {view.signingLabel && (
              <span style={{ fontSize: 6, color: '#bbb', fontFamily: 'monospace', letterSpacing: 0.5 }}>{view.signingLabel}</span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default ClassicPrint
