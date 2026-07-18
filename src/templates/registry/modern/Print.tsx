import React from 'react'
import type { CredentialView } from '@/templates/types'

const ACCENT = '#0d9488' // teal-600
const FONT = "'Helvetica Neue', Helvetica, Arial, sans-serif"

/**
 * Modern print certificate — A4 landscape with a full-height vertical accent
 * band on the left carrying the badge + QR, and a clean left-aligned body.
 */
export function ModernPrint({ view }: { view: CredentialView }) {
  const { achievement, issuer, recipient } = view

  return (
    <div className="print-certificate">
      <style>{`
        @media print {
          @page { size: A4 landscape; margin: 12mm; }
        }
      `}</style>
      <div
        style={{
          fontFamily: FONT,
          width: '100%',
          minHeight: '182mm',
          display: 'flex',
          border: `1px solid ${ACCENT}`,
          borderRadius: 10,
          overflow: 'hidden',
          color: '#0f172a',
          background: '#fff',
        }}
      >
        {/* ── Accent band ── */}
        <div
          style={{
            width: 200,
            flexShrink: 0,
            background: `linear-gradient(180deg, ${ACCENT} 0%, #134e4a 100%)`,
            color: '#fff',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '32px 20px',
          }}
        >
          <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', textAlign: 'center' }}>
            Alacrity
            <br />
            OpenBadges
          </div>

          {achievement.badgeImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={achievement.badgeImageUrl} alt="" style={{ width: 110, height: 110, objectFit: 'contain', background: 'rgba(255,255,255,0.12)', borderRadius: 16, padding: 10 }} />
          ) : (
            <div style={{ fontSize: 72 }}>🏅</div>
          )}

          {view.qrDataUrl ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={view.qrDataUrl} alt="Verify" style={{ width: 64, height: 64, background: '#fff', borderRadius: 6, padding: 4 }} />
              <span style={{ fontSize: 6, letterSpacing: 0.5, opacity: 0.8, fontFamily: 'monospace' }}>Scan to verify</span>
            </div>
          ) : (
            <div style={{ height: 64 }} />
          )}
        </div>

        {/* ── Body ── */}
        <div style={{ flex: 1, padding: '48px 56px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 16 }}>
          <div style={{ fontSize: 11, letterSpacing: 3, textTransform: 'uppercase', color: ACCENT, fontWeight: 700 }}>
            Certificate of Achievement
          </div>

          <div>
            <div style={{ fontSize: 12, color: '#64748b' }}>This certifies that</div>
            <div style={{ fontSize: 40, fontWeight: 800, margin: '4px 0', letterSpacing: -0.5 }}>{recipient.name}</div>
            <div style={{ fontSize: 12, color: '#64748b' }}>has earned the credential</div>
            <div style={{ fontSize: 22, fontWeight: 700, marginTop: 4, color: ACCENT }}>{achievement.name}</div>
          </div>

          {achievement.description && (
            <div style={{ fontSize: 12, lineHeight: 1.6, color: '#475569', maxWidth: '90%', whiteSpace: 'pre-line' }}>
              {achievement.description}
            </div>
          )}

          {achievement.criteriaNarrative && (
            <div style={{ fontSize: 10, lineHeight: 1.6, color: '#64748b', maxWidth: '90%', whiteSpace: 'pre-line' }}>
              <strong style={{ textTransform: 'uppercase', letterSpacing: 1, color: ACCENT }}>Criteria: </strong>
              {achievement.criteriaNarrative}
            </div>
          )}

          <div
            style={{
              display: 'flex',
              gap: 48,
              marginTop: 12,
              paddingTop: 16,
              borderTop: '1px solid #e2e8f0',
              fontSize: 11,
              color: '#475569',
            }}
          >
            <div>
              <div style={{ fontSize: 9, textTransform: 'uppercase', letterSpacing: 1, color: '#94a3b8' }}>Issued by</div>
              <div style={{ fontWeight: 600 }}>{issuer.name}</div>
            </div>
            <div>
              <div style={{ fontSize: 9, textTransform: 'uppercase', letterSpacing: 1, color: '#94a3b8' }}>Date</div>
              <div style={{ fontWeight: 600 }}>{view.issuanceDateLabel}</div>
            </div>
            {view.expirationDateLabel && (
              <div>
                <div style={{ fontSize: 9, textTransform: 'uppercase', letterSpacing: 1, color: '#94a3b8' }}>Expires</div>
                <div style={{ fontWeight: 600 }}>{view.expirationDateLabel}</div>
              </div>
            )}
            <div>
              <div style={{ fontSize: 9, textTransform: 'uppercase', letterSpacing: 1, color: '#94a3b8' }}>Status</div>
              <div style={{ fontWeight: 600 }}>{view.statusLabel}</div>
            </div>
          </div>

          {view.signingLabel && (
            <div style={{ fontSize: 8, color: '#cbd5e1', fontFamily: 'monospace', letterSpacing: 0.5 }}>{view.signingLabel}</div>
          )}
        </div>
      </div>
    </div>
  )
}

export default ModernPrint
