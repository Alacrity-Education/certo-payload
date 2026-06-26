'use client'
import React, { useRef } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import Image from 'next/image'

interface CredentialBadgeProps {
  badgeImageUrl: string | null
  achievementName: string
  description: string | null
  criteriaNarrative: string | null
  issuerName: string
  issuerImageUrl: string | null
  issuerUrl: string | null
  recipientName: string
  issuanceDate: string
  expirationDate: string | null
  revoked: boolean
  uid: string
}

export function CredentialBadge({
  badgeImageUrl,
  achievementName,
  description,
  criteriaNarrative,
  issuerName,
  issuerImageUrl,
  issuerUrl,
  recipientName,
  issuanceDate,
  expirationDate,
  revoked,
  uid,
}: CredentialBadgeProps) {
  const container = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    gsap.from('.badge-image', { scale: 0.8, opacity: 0, duration: 0.6, ease: 'back.out(1.7)' })
    gsap.from('.credential-meta > *', { y: 20, opacity: 0, stagger: 0.1, delay: 0.25 })
  }, { scope: container })

  const statusBadge = revoked
    ? <span className="badge badge-error gap-1">Revoked</span>
    : expirationDate && new Date(expirationDate) < new Date()
      ? <span className="badge badge-warning gap-1">Expired</span>
      : <span className="badge badge-success gap-1">✓ Valid</span>

  return (
    <div ref={container} className="max-w-2xl mx-auto">
      {/* Badge image */}
      <div className="badge-image flex justify-center mb-8">
        {badgeImageUrl ? (
          <div className="relative w-40 h-40 rounded-2xl overflow-hidden border-4 border-primary/30 shadow-lg">
            <Image src={badgeImageUrl} alt={achievementName} fill className="object-contain p-2" unoptimized />
          </div>
        ) : (
          <div className="w-40 h-40 rounded-2xl bg-primary/10 flex items-center justify-center text-6xl border-4 border-primary/30">
            🏅
          </div>
        )}
      </div>

      {/* Credential metadata */}
      <div className="credential-meta space-y-6">
        {/* Title + status */}
        <div className="text-center">
          <div className="flex justify-center mb-3">{statusBadge}</div>
          <h1 className="text-3xl font-bold leading-tight">{achievementName}</h1>
        </div>

        {/* Description */}
        {description && (
          <p className="text-center text-base-content/70 leading-relaxed max-w-xl mx-auto whitespace-pre-line">
            {description}
          </p>
        )}

        {/* Recipient */}
        <div className="card card-bordered bg-transparent">
          <div className="card-body py-4 px-6">
            <p className="text-xs uppercase tracking-widest text-base-content/50 font-medium mb-1">Awarded to</p>
            <p className="font-semibold text-lg">{recipientName}</p>
          </div>
        </div>

        {/* Issuer */}
        <div className="card card-bordered bg-transparent">
          <div className="card-body py-4 px-6">
            <p className="text-xs uppercase tracking-widest text-base-content/50 font-medium mb-2">Issued by</p>
            <div className="flex items-center gap-3">
              {issuerImageUrl && (
                <div className="avatar">
                  <div className="w-10 rounded-full">
                    <Image src={issuerImageUrl} alt={issuerName} width={40} height={40} unoptimized />
                  </div>
                </div>
              )}
              <div>
                <p className="font-semibold">{issuerName}</p>
                {issuerUrl && (
                  <a href={issuerUrl} target="_blank" rel="noopener noreferrer"
                    className="text-sm text-primary link link-hover">{issuerUrl}</a>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Criteria */}
        {criteriaNarrative && (
          <div className="card card-bordered bg-transparent">
            <div className="card-body py-4 px-6">
              <p className="text-xs uppercase tracking-widest text-base-content/50 font-medium mb-1">How it was earned</p>
              <p className="leading-relaxed whitespace-pre-line">{criteriaNarrative}</p>
            </div>
          </div>
        )}

        {/* Dates */}
        <div className="flex gap-4">
          <div className="card card-bordered bg-transparent flex-1">
            <div className="card-body py-4 px-6">
              <p className="text-xs uppercase tracking-widest text-base-content/50 font-medium mb-1">Issued</p>
              <p className="font-medium">{new Date(issuanceDate).toLocaleDateString(undefined, { dateStyle: 'long' })}</p>
            </div>
          </div>
          {expirationDate && (
            <div className="card card-bordered bg-transparent flex-1">
              <div className="card-body py-4 px-6">
                <p className="text-xs uppercase tracking-widest text-base-content/50 font-medium mb-1">Expires</p>
                <p className="font-medium">{new Date(expirationDate).toLocaleDateString(undefined, { dateStyle: 'long' })}</p>
              </div>
            </div>
          )}
        </div>

        {/* Verify link */}
        <div className="text-center pt-2">
          <a href={`/credentials/${uid}/verify`} className="btn btn-outline btn-sm gap-2">
            <span>🔍</span> View verification details
          </a>
        </div>
      </div>
    </div>
  )
}
