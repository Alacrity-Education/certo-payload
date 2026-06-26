'use client'
import React, { useRef } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'

interface Check {
  id: string
  name: string
  status: string
  message: string
}

interface VerificationChecksProps {
  verified: boolean
  checks: Check[]
}

const statusConfig: Record<string, { icon: string; badgeClass: string }> = {
  success: { icon: '✓', badgeClass: 'badge-success' },
  error:   { icon: '✕', badgeClass: 'badge-error' },
  warning: { icon: '⚠', badgeClass: 'badge-warning' },
}

export function VerificationChecks({ verified, checks }: VerificationChecksProps) {
  const container = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    gsap.from('.verify-card', { y: 24, opacity: 0, stagger: 0.15, duration: 0.5, ease: 'power2.out' })
  }, { scope: container })

  return (
    <div ref={container} className="space-y-4">
      {/* Overall verdict */}
      <div className={`alert ${verified ? 'alert-success' : 'alert-error'} mb-8`}>
        <span className="text-lg font-semibold">
          {verified ? '✓ Credential is valid' : '✕ Credential could not be verified'}
        </span>
      </div>

      {/* Individual checks */}
      {checks.map((check) => {
        const cfg = statusConfig[check.status] ?? statusConfig.error
        return (
          <div key={check.id} className="verify-card card card-bordered bg-base-100 shadow-sm">
            <div className="card-body py-4 px-6 flex-row items-center gap-4">
              <span className={`badge ${cfg.badgeClass} badge-lg text-base font-bold w-8 h-8 rounded-full`}>
                {cfg.icon}
              </span>
              <div className="flex-1">
                <p className="font-semibold">{check.name}</p>
                <p className="text-sm text-base-content/60">{check.message}</p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
