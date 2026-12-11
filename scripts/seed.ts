#!/usr/bin/env tsx
/**
 * Seed script — creates a complete demo dataset.
 * Idempotent: safe to run multiple times (skips data that already exists).
 *
 * Usage:
 *   npm run seed
 *
 * Prerequisites: DATABASE_URL must be reachable (docker start certo-db).
 */

import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

// ─── Badge SVG ────────────────────────────────────────────────────────────────
const BADGE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="200" height="200">
  <polygon points="50,5 95,27.5 95,72.5 50,95 5,72.5 5,27.5" fill="#059669" stroke="#047857" stroke-width="2"/>
  <circle cx="50" cy="50" r="28" fill="rgba(255,255,255,0.15)"/>
  <text x="50" y="45" text-anchor="middle" fill="white" font-size="28" font-family="sans-serif" font-weight="bold">C</text>
  <text x="50" y="65" text-anchor="middle" fill="white" font-size="9" font-family="sans-serif" letter-spacing="2">CERTO</text>
</svg>`

// ─── Helpers ──────────────────────────────────────────────────────────────────
function log(msg: string) { console.log(`  ${msg}`) }
function section(title: string) { console.log(`\n▸ ${title}`) }
function done(label: string, id: number | string) { log(`✓ ${label} (id=${id})`) }
function skip(label: string) { log(`· ${label} already exists, skipped`) }

// ─── Main ─────────────────────────────────────────────────────────────────────
async function seed() {
  console.log('\n🌱  Certo seed starting…')

  const payload = await getPayload({ config })

  // ── 1. Admin user ──────────────────────────────────────────────────────────
  section('Users')

  let adminUser
  const existingAdmin = await payload.find({
    collection: 'users',
    where: { email: { equals: 'admin@certo.local' } },
    limit: 1,
  })
  if (existingAdmin.docs[0]) {
    adminUser = existingAdmin.docs[0]
    skip('admin@certo.local')
  } else {
    adminUser = await payload.create({
      collection: 'users',
      data: {
        email: 'admin@certo.local',
        password: 'changeme',
        role: 'admin',
      },
    })
    done('admin@certo.local', adminUser.id)
  }

  // ── 2. Issuer user ─────────────────────────────────────────────────────────
  let issuerUser
  const existingIssuer = await payload.find({
    collection: 'users',
    where: { email: { equals: 'issuer@certo.local' } },
    limit: 1,
  })
  if (existingIssuer.docs[0]) {
    issuerUser = existingIssuer.docs[0]
    skip('issuer@certo.local')
  } else {
    issuerUser = await payload.create({
      collection: 'users',
      data: {
        email: 'issuer@certo.local',
        password: 'changeme',
        role: 'issuer',
      },
    })
    done('issuer@certo.local', issuerUser.id)
  }

  // ── 3. Recipient user ──────────────────────────────────────────────────────
  let recipientUser
  const existingRecipient = await payload.find({
    collection: 'users',
    where: { email: { equals: 'alice@example.com' } },
    limit: 1,
  })
  if (existingRecipient.docs[0]) {
    recipientUser = existingRecipient.docs[0]
    skip('alice@example.com')
  } else {
    recipientUser = await payload.create({
      collection: 'users',
      data: {
        email: 'alice@example.com',
        password: 'changeme',
        role: 'recipient',
      },
    })
    done('alice@example.com', recipientUser.id)
  }

  // ── 4. Issuer profile ──────────────────────────────────────────────────────
  section('Profiles')

  let issuerProfile
  const existingIssuerProfile = await payload.find({
    collection: 'profiles',
    where: { email: { equals: 'issuer@certo.local' } },
    limit: 1,
  })
  if (existingIssuerProfile.docs[0]) {
    issuerProfile = existingIssuerProfile.docs[0]
    skip('Acme University (issuer profile)')
  } else {
    issuerProfile = await payload.create({
      collection: 'profiles',
      data: {
        name: 'Acme University',
        email: 'issuer@certo.local',
        url: 'https://acme.example.com',
        isIssuer: true,
        isRecipient: false,
        user: [issuerUser.id],
      },
    })
    done('Acme University (issuer profile)', issuerProfile.id)
  }

  // ── 5. Recipient profile ───────────────────────────────────────────────────
  let recipientProfile
  const existingRecipientProfile = await payload.find({
    collection: 'profiles',
    where: { email: { equals: 'alice@example.com' } },
    limit: 1,
  })
  if (existingRecipientProfile.docs[0]) {
    recipientProfile = existingRecipientProfile.docs[0]
    skip('Alice Smith (recipient profile)')
  } else {
    recipientProfile = await payload.create({
      collection: 'profiles',
      data: {
        name: 'Alice Smith',
        email: 'alice@example.com',
        isRecipient: true,
        isIssuer: false,
        user: [recipientUser.id],
      },
    })
    done('Alice Smith (recipient profile)', recipientProfile.id)
  }

  // ── 6. Badge image (Media) ─────────────────────────────────────────────────
  section('Media')

  let badgeMedia
  const existingMedia = await payload.find({
    collection: 'media',
    where: { filename: { equals: 'certo-badge.svg' } },
    limit: 1,
  })
  if (existingMedia.docs[0]) {
    badgeMedia = existingMedia.docs[0]
    skip('certo-badge.svg')
  } else {
    const svgBuffer = Buffer.from(BADGE_SVG)
    badgeMedia = await payload.create({
      collection: 'media',
      data: { alt: 'Certo badge' },
      file: {
        data: svgBuffer,
        mimetype: 'image/svg+xml',
        name: 'certo-badge.svg',
        size: svgBuffer.length,
      },
    })
    done('certo-badge.svg', badgeMedia.id)
  }

  // ── 7. Achievement ─────────────────────────────────────────────────────────
  section('Achievements')

  let achievement
  const existingAchievement = await payload.find({
    collection: 'achievements',
    where: { name: { equals: 'Open Web Foundations' } },
    limit: 1,
  })
  if (existingAchievement.docs[0]) {
    achievement = existingAchievement.docs[0]
    skip('Open Web Foundations')
  } else {
    achievement = await payload.create({
      collection: 'achievements',
      data: {
        name: 'Open Web Foundations',
        description: 'Demonstrates a solid understanding of modern web fundamentals including HTML, CSS and JavaScript.',
        image: badgeMedia.id,
        achievementType: 'Badge',
        criteria: { narrative: 'Complete the Open Web Foundations curriculum and pass the final assessment with a score of 80% or above.' },
        issuer: issuerProfile.id,
        tags: [{ tag: 'web' }, { tag: 'fundamentals' }],
      },
    })
    done('Open Web Foundations', achievement.id)
  }

  // ── 8. Credential ──────────────────────────────────────────────────────────
  section('Credentials')

  let credential
  const existingCredential = await payload.find({
    collection: 'credentials',
    where: { achievement: { equals: achievement.id } },
    limit: 1,
    depth: 0,
  })
  if (existingCredential.docs[0]) {
    credential = existingCredential.docs[0]
    skip(`Credential for Alice (uid=${credential.uid ?? 'pending'})`)
  } else {
    credential = await payload.create({
      collection: 'credentials',
      draft: false,
      data: {
        name: achievement.name,
        issuanceDate: new Date().toISOString(),
        achievement: achievement.id,
        issuer: issuerProfile.id,
        recipient: recipientProfile.id,
      },
    })
    done(`Credential for Alice (uid=${credential.uid ?? 'pending signing'})`, credential.id)
  }

  // ── Summary ────────────────────────────────────────────────────────────────
  console.log('\n✅  Seed complete!\n')
  console.log('  Demo accounts (password: changeme)')
  console.log('  ─────────────────────────────────────')
  console.log('  Admin      admin@certo.local')
  console.log('  Issuer     issuer@certo.local')
  console.log('  Recipient  alice@example.com')
  console.log()
  console.log('  Key URLs')
  console.log('  ─────────────────────────────────────')
  console.log('  App         http://localhost:3000')
  console.log('  Admin       http://localhost:3000/admin')
  console.log('  Dashboard   http://localhost:3000/dashboard')
  if (credential.uid) {
    console.log(`  Credential  http://localhost:3000/credentials/${credential.uid}`)
  }
  console.log('  MailHog     http://localhost:8025')
  console.log()

  process.exit(0)
}

seed().catch(err => {
  console.error('\n❌  Seed failed:', err?.message ?? err)
  process.exit(1)
})
