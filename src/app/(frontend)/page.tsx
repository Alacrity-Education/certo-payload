import React from 'react'
import { HomeHero } from '../../components/HomeHero'

const features = [
  {
    icon: '🏅',
    title: 'Issue badges instantly',
    desc: 'Create achievement types once, award them to anyone with a single click.',
  },
  {
    icon: '🔐',
    title: 'Cryptographically signed',
    desc: 'Every credential carries an Ed25519 signature — unforgeable and independently verifiable.',
  },
  {
    icon: '🌐',
    title: 'Open standard',
    desc: 'Built on W3C Verifiable Credentials and Open Badges 3.0 — works with any compatible wallet.',
  },
]

export default function HomePage() {
  return (
    <main>
      <HomeHero />
      <section className="max-w-5xl mx-auto px-4 pb-24 grid sm:grid-cols-3 gap-6">
        {features.map((f) => (
          <div key={f.title} className="card card-bordered bg-base-100 shadow-sm">
            <div className="card-body">
              <div className="text-4xl mb-3">{f.icon}</div>
              <h2 className="card-title text-base">{f.title}</h2>
              <p className="text-base-content/70 text-sm leading-relaxed">{f.desc}</p>
            </div>
          </div>
        ))}
      </section>
      <footer className="border-t border-base-200 py-6 text-center text-sm text-base-content/50">
        Alacrity OpenBadges &mdash; Open Badges 3.0 &middot; <a href="/admin" className="link link-hover">Admin</a>
      </footer>
    </main>
  )
}
