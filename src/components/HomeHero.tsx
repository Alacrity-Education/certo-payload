'use client'
import React, { useRef } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'

export function HomeHero() {
  const container = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    gsap.from('.hero-eyebrow', { y: 20, opacity: 0, duration: 0.5 })
    gsap.from('.hero-title', { y: 30, opacity: 0, duration: 0.6, delay: 0.1 })
    gsap.from('.hero-desc', { y: 20, opacity: 0, duration: 0.5, delay: 0.25 })
    gsap.from('.hero-cta', { y: 16, opacity: 0, duration: 0.5, delay: 0.4, stagger: 0.1 })
  }, { scope: container })

  return (
    <div ref={container} className="max-w-3xl mx-auto text-center py-24 px-4">
      <span className="hero-eyebrow badge badge-outline badge-primary mb-6 text-sm font-medium">
        Open Badges 3.0
      </span>
      <h1 className="hero-title text-5xl lg:text-7xl font-bold leading-tight mb-6">
        Issue digital credentials
        <span className="text-primary"> anyone can verify</span>
      </h1>
      <p className="hero-desc text-xl text-base-content/70 mb-10 max-w-xl mx-auto leading-relaxed">
        Sign, share and verify tamper-proof badges and certificates using the W3C Verifiable Credentials standard.
      </p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <a href="/login" className="hero-cta btn btn-primary btn-lg">
          Sign in
        </a>
        <a href="/dashboard" className="hero-cta btn btn-outline btn-lg">
          Dashboard
        </a>
      </div>
    </div>
  )
}
