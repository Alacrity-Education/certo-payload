'use client'
import React from 'react'
import Image from 'next/image'
import { CredentialActions } from '@/templates/CredentialActions'
import type { CredentialView } from '@/templates/types'

const ACCENT = '#0d9488' // teal-600

/**
 * Modern browser view — a two-column, edge-to-edge hero: badge + status on a
 * tinted panel, credential details in a clean stacked list beside it.
 */
export function ModernPage({ view }: { view: CredentialView }) {
  const { achievement, issuer, recipient } = view
  const statusColor =
    view.statusLabel === 'Revoked' ? '#dc2626' : view.statusLabel === 'Expired' ? '#d97706' : ACCENT

  return (
    <div className="max-w-4xl mx-auto px-4 py-16">
      <div className="grid md:grid-cols-[minmax(0,260px)_1fr] gap-0 rounded-3xl overflow-hidden border border-base-300 shadow-xl">
        {/* ── Left panel: badge + status ── */}
        <div
          className="flex flex-col items-center justify-center gap-5 p-8 text-center"
          style={{ background: `linear-gradient(160deg, ${ACCENT} 0%, #134e4a 100%)` }}
        >
          {achievement.badgeImageUrl ? (
            <div className="relative w-32 h-32 rounded-2xl overflow-hidden bg-white/10 backdrop-blur border border-white/20">
              <Image src={achievement.badgeImageUrl} alt={achievement.name} fill className="object-contain p-2" unoptimized />
            </div>
          ) : (
            <div className="w-32 h-32 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-6xl">🏅</div>
          )}
          <span
            className="text-xs font-semibold uppercase tracking-widest px-3 py-1 rounded-full"
            style={{ background: 'rgba(255,255,255,0.15)', color: '#fff' }}
          >
            {view.statusLabel === 'Valid' ? '✓ Valid' : view.statusLabel}
          </span>
          {achievement.type && (
            <span className="text-[11px] uppercase tracking-widest text-white/60">{achievement.type}</span>
          )}
        </div>

        {/* ── Right panel: details ── */}
        <div className="bg-base-100 p-8 md:p-10 space-y-6">
          <div>
            <p className="text-xs uppercase tracking-widest font-medium" style={{ color: ACCENT }}>
              Digital Credential
            </p>
            <h1 className="text-3xl font-bold leading-tight mt-1">{achievement.name}</h1>
          </div>

          {achievement.description && (
            <p className="text-base-content/70 leading-relaxed whitespace-pre-line">{achievement.description}</p>
          )}

          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-widest text-base-content/50 mb-0.5">Awarded to</dt>
              <dd className="font-semibold">{recipient.name}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-widest text-base-content/50 mb-0.5">Issued by</dt>
              <dd className="font-semibold flex items-center gap-2">
                {issuer.imageUrl && (
                  <span className="inline-block w-6 h-6 rounded-full overflow-hidden">
                    <Image src={issuer.imageUrl} alt={issuer.name} width={24} height={24} unoptimized />
                  </span>
                )}
                {issuer.name}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-widest text-base-content/50 mb-0.5">Issued</dt>
              <dd className="font-medium">{view.issuanceDateLabel}</dd>
            </div>
            {view.expirationDateLabel && (
              <div>
                <dt className="text-xs uppercase tracking-widest text-base-content/50 mb-0.5">Expires</dt>
                <dd className="font-medium">{view.expirationDateLabel}</dd>
              </div>
            )}
          </dl>

          {achievement.criteriaNarrative && (
            <div className="rounded-xl bg-base-200/60 p-4">
              <p className="text-xs uppercase tracking-widest text-base-content/50 mb-1">How it was earned</p>
              <p className="text-sm leading-relaxed whitespace-pre-line">{achievement.criteriaNarrative}</p>
            </div>
          )}

          <CredentialActions view={view} className="flex flex-wrap gap-2 pt-2 no-print" />
        </div>
      </div>
    </div>
  )
}

export default ModernPage
