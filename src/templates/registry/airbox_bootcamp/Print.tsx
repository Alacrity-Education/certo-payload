import React from 'react'
import type { CredentialView } from '@/templates/types'

const INDIGO = '#241a63' // deep navy-indigo used for the headings (AiRBOX brand)
const INK = '#1f1a2e' // near-black body text
const MUTED = '#4b4560' // secondary text
const FONT = "'Helvetica Neue', Helvetica, Arial, sans-serif"
// Pre-composed A4-landscape print background (circuit + ring + bird + logo),
// served from the media folder.
const PRINT_BG = '/api/media/file/print.png'

/**
 * Airbox bootcamp print certificate — the static, print-ready twin of the page
 * design: the same circuit background and centered badge + primary-coloured
 * title, the Awarded-to / Issuer / Issued / Status rows and criteria, plus a
 * verify QR. No animation (print), no action buttons.
 *
 * `printColorAdjust: exact` asks the browser to render the background image and
 * colours faithfully instead of stripping them for print.
 */
export function AirboxBootcampPrint({ view }: { view: CredentialView }) {
  const { achievement, issuer, recipient } = view

  const footLabel: React.CSSProperties = { fontSize: 12, fontWeight: 700, color: INK }
  const footValue: React.CSSProperties = {
    fontSize: 13,
    fontWeight: 400,
    color: MUTED,
    marginTop: 2,
  }

  return (
    <div className="print-certificate">
      <style>{`
        @page { size: A4 landscape; margin: 0; }
        /* Fill the page box exactly. A fixed element in paged media is sized to
           the page — no unreliable "vh", so the certificate always starts at the
           top edge and fills the sheet. */
        .print-certificate .airbox-print-page {
          position: fixed;
          inset: 0;
        }
      `}</style>
      <div
        className="airbox-print-page"
        style={{
          overflow: 'hidden',
          background: '#ffffff',
          fontFamily: FONT,
          color: '#1f1a2e',
          WebkitPrintColorAdjust: 'exact',
          printColorAdjust: 'exact',
        }}
      >
        {/* Pre-composed print background. It is already A4-landscape (1.414),
            the same ratio as the page, so `cover` fills edge-to-edge with no
            crop and no white margin. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={PRINT_BG}
          alt=""
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />

        {/* Content — laid out inside the ring (see reference.png) */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: '20mm 28mm',
          }}
        >
          <div
            style={{
              maxWidth: 640,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            {/* Badge */}
            {achievement.badgeImageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={achievement.badgeImageUrl}
                alt=""
                style={{ width: 130, height: 130, objectFit: 'contain' }}
              />
            ) : (
              <div style={{ fontSize: 84 }}>🏅</div>
            )}

            {/* Heading */}
            <div
              style={{
                marginTop: 18,
                fontSize: 20,
                fontWeight: 800,
                letterSpacing: 1.5,
                textTransform: 'uppercase',
                color: INDIGO,
              }}
            >
              Certificate of Achievement
            </div>

            {/* Recipient */}
            <div
              style={{
                marginTop: 30,
                fontSize: 26,
                fontWeight: 400,
                letterSpacing: 1,
                textTransform: 'uppercase',
                color: INK,
                lineHeight: 1.1,
              }}
            >
              {recipient.name}
            </div>

            {/* Achievement name */}
            <div
              style={{
                marginTop: 26,
                fontSize: 22,
                fontWeight: 800,
                letterSpacing: 1,
                textTransform: 'uppercase',
                color: INDIGO,
              }}
            >
              {achievement.name}
            </div>

            {/* Criteria */}
            {achievement.criteriaNarrative && (
              <p
                style={{
                  marginTop: 26,
                  fontSize: 9,
                  fontWeight: 600,
                  lineHeight: 1.6,
                  color: INK,
                  whiteSpace: 'pre-line',
                }}
              >
                <span style={{ fontWeight: 800 }}>Criteria: </span>
                {achievement.criteriaNarrative}
              </p>
            )}

            {/* Issued by / Date / Status */}
            <div
              style={{
                marginTop: 48,
                display: 'flex',
                gap: 48,
                flexWrap: 'wrap',
                justifyContent: 'center',
                alignItems: 'flex-start',
              }}
            >
              <div>
                <div style={footLabel}>Issued by</div>
                <div
                  style={{
                    ...footValue,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                  }}
                >
                  {issuer.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={issuer.imageUrl}
                      alt=""
                      style={{ width: 20, height: 20, borderRadius: '50%', objectFit: 'cover' }}
                    />
                  )}
                  {issuer.name}
                </div>
              </div>
              <div>
                <div style={footLabel}>Date</div>
                <div style={footValue}>{view.issuanceDateLabel}</div>
              </div>
              {view.expirationDateLabel && (
                <div>
                  <div style={footLabel}>Expires</div>
                  <div style={footValue}>{view.expirationDateLabel}</div>
                </div>
              )}
              {/* <div>
                <div style={footLabel}>Status</div>
                <div style={{ ...footValue, textTransform: 'uppercase' }}>{view.statusLabel}</div>
              </div> */}
            </div>
          </div>
        </div>

        {/* Verify QR — bottom right */}
        {view.qrDataUrl && (
          <div
            style={{
              position: 'absolute',
              bottom: '14mm',
              right: '16mm',
              zIndex: 2,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 3,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={view.qrDataUrl}
              alt="Verify credential"
              style={{ width: 66, height: 66, background: '#fff', borderRadius: 6, padding: 4 }}
            />
            <span style={{ fontSize: 7, color: '#8a8496', fontFamily: 'monospace' }}>
              Scan to verify
            </span>
            {view.signingLabel && (
              <span
                style={{
                  fontSize: 7,
                  color: '#b7b2c2',
                  fontFamily: 'monospace',
                  letterSpacing: 0.5,
                }}
              >
                {view.signingLabel}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default AirboxBootcampPrint
