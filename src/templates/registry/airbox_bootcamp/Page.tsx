'use client'
import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import gsap from 'gsap'
import { CredentialActions } from '@/templates/CredentialActions'
import { CircuitBackground } from './CircuitBackground'
import type { CredentialView } from '@/templates/types'

/**
 * AirBox Bootcamp browser view — the credential sits inside a large dashed
 * "circuit" circle anchored to the bottom of the screen, with the animated
 * circuit traces flowing behind it. The text has its own translucent white
 * panel for legibility while the artwork shows through everywhere else.
 */
export function ModernPage({ view }: { view: CredentialView }) {
  const { achievement, issuer, recipient } = view

  const ringRef = useRef<HTMLDivElement>(null)
  const spinRef = useRef<gsap.core.Tween | null>(null)
  const [ready, setReady] = useState(false)

  // While the circuit is loading, gently rotate the ring as a loading cue.
  useEffect(() => {
    const el = ringRef.current
    if (!el) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const spin = gsap.to(el, { rotation: '+=360', duration: 16, ease: 'none', repeat: -1 })
    spinRef.current = spin
    return () => {
      spin.kill()
      spinRef.current = null
    }
  }, [])

  // Once the circuit is ready, ease the ring rotation to a stop.
  useEffect(() => {
    if (!ready || !spinRef.current) return
    const spin = spinRef.current
    gsap.to(spin, { timeScale: 0, duration: 1, ease: 'power2.out', onComplete: () => spin.kill() })
  }, [ready])

  return (
    <div className="relative min-h-screen w-full overflow-hidden">
      {/* ── Background ─────────────────────────────────────────── */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        {/* Circuit traces + bird — full-screen cover, animated. On < lg it
            anchors left so the corner traces and the bottom-left bird stay in
            view instead of being cropped to the (empty) centre. */}
        <CircuitBackground
          src="/api/media/file/airbox_certificate_bg.svg"
          className="absolute inset-0 h-full w-full [&_svg]:h-full [&_svg]:w-full"
          onReady={() => setReady(true)}
        />
        {/* Dashed ring — desktop only, centred full-screen (as before the
            responsive work). Removed on < lg so the circuit + bird carry the
            smaller layouts. Inner wrapper is the rotation target for the load spin. */}
        <div className="absolute inset-0 hidden lg:block">
          <div ref={ringRef} className="relative h-full w-full">
            <Image
              src="/api/media/file/airbox_certificate_bg_circle.svg"
              alt=""
              fill
              priority
              className="select-none object-cover"
            />
          </div>
        </div>
      </div>

      {/* ── Content (upper area, within the dome) ── */}
      <div className="relative z-10 flex min-h-screen w-full flex-col items-center justify-center gap-8 px-4 py-12">
        <div className="flex w-full max-w-xl flex-col items-center gap-5">
          {/* Badge */}
          {achievement.badgeImageUrl ? (
            <div className="relative h-24 w-48 sm:h-28 sm:w-56 md:h-32 md:w-64">
              <Image
                src={achievement.badgeImageUrl}
                alt={achievement.name}
                fill
                className="object-contain bg-inherit"
                unoptimized
              />
            </div>
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-5xl sm:h-32 sm:w-32 sm:text-6xl">
              🏅
            </div>
          )}

          {/* White panel behind the text only */}
          <div className="w-full rounded-3xl bg-inherit px-5 py-6  sm:px-8 sm:py-8">
            <h1 className="text-center text-3xl font-bold leading-tight text-primary sm:text-4xl md:text-5xl">
              {achievement.name}
            </h1>

            {achievement.description && (
              <p className="mt-4 whitespace-pre-line text-center leading-relaxed text-base-content/70">
                {achievement.description}
              </p>
            )}

            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5">
              <div className="min-w-0">
                <dt className="mb-0.5 text-xs uppercase tracking-widest text-base-content/50">
                  Awarded to
                </dt>
                <dd className="font-semibold break-words">{recipient.name}</dd>
              </div>
              <div className="min-w-0 text-right">
                <dt className="mb-0.5 text-xs uppercase tracking-widest text-base-content/50">
                  Issuer
                </dt>
                <dd className="flex items-center justify-end gap-2 font-semibold">
                  {issuer.imageUrl && (
                    <span className="inline-block h-6 w-6 shrink-0 overflow-hidden rounded-full">
                      <Image
                        src={issuer.imageUrl}
                        alt={issuer.name}
                        width={24}
                        height={24}
                        unoptimized
                      />
                    </span>
                  )}
                  <span className="min-w-0 break-words">{issuer.name}</span>
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="mb-0.5 text-xs uppercase tracking-widest text-base-content/50">
                  Issued
                </dt>
                <dd className="font-medium break-words">{view.issuanceDateLabel}</dd>
              </div>
              <div className="min-w-0 text-right">
                <dt className="mb-0.5 text-xs uppercase tracking-widest text-base-content/50">
                  Status
                </dt>
                <dd className="font-medium">
                  {view.statusLabel === 'Valid' ? 'Valid' : view.statusLabel}
                </dd>
              </div>
            </dl>

            {achievement.criteriaNarrative && (
              <div className="mt-6">
                <p className="text-center text-xs uppercase tracking-widest text-base-content/50">
                  Criterias proved:
                </p>
                <p className="mt-1 whitespace-pre-line text-center leading-relaxed">
                  {achievement.criteriaNarrative}
                </p>
              </div>
            )}
          </div>
        </div>

        <CredentialActions
          view={view}
          className="flex flex-wrap justify-center gap-3 no-print md:pt-10"
        />
      </div>
    </div>
  )
}

export default ModernPage
