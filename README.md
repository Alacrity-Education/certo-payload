# Certo

Open Badges 3.0 digital credential platform built with PayloadCMS v3 and Next.js 15.

Issue tamper-proof badges and certificates as W3C Verifiable Credentials, signed with Ed25519.
Recipients get a permanent public URL they can share; anyone can verify the signature independently.

---

## Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router, Turbopack) |
| CMS / API | PayloadCMS v3 |
| Database | PostgreSQL (via `@payloadcms/db-postgres`) |
| Signing | Ed25519 via `jose` (compact JWT / JWS) |
| Credential standard | W3C Verifiable Credentials v2 + Open Badges 3.0 |
| Styling | Tailwind CSS v4 + DaisyUI v5 |
| Animations | GSAP + `@gsap/react` |
| Email (dev) | MailHog |

---

## Prerequisites

- Node.js 22.23.5+ (or 24.22.3+) — required by Payload 3.96
- Docker (for Postgres + MailHog)

---

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Copy and fill in env vars
cp .env.example .env
# Edit .env — see "Environment variables" section below

# 3. Start Postgres
docker run -d --name certo-db \
  -e POSTGRES_PASSWORD=postgres \
  -p 54322:5432 \
  postgres:16

# 4. Start MailHog (optional — captures outgoing emails)
docker run -d --name certo-mailhog \
  -p 1025:1025 -p 8025:8025 \
  mailhog/mailhog

# 5. Generate an Ed25519 signing key
npm run generate:key
# Copy the ED25519_PRIVATE_KEY_PKCS8 value into .env

# 6. Start the dev server (runs migrations automatically)
npm run dev

# 7. Seed demo data
npm run seed
```

Open `http://localhost:3000` — the landing page is live.
Open `http://localhost:3000/admin` — create your first Payload admin user on first run.

---

## Environment variables

| Variable | Example | Notes |
|---|---|---|
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:54322/postgres` | Postgres connection string |
| `PAYLOAD_SECRET` | `<32+ char random string>` | JWT signing secret for Payload sessions |
| `PUBLIC_URL` | `http://localhost:3000` | Embedded in credential `@id` and `verificationMethod` |
| `SMTP_HOST` | `localhost` | SMTP host (MailHog in dev) |
| `SMTP_PORT` | `1025` | SMTP port |
| `SMTP_FROM` | `noreply@certo.local` | Sender address |
| `SMTP_FROM_NAME` | `Certo` | Sender display name |
| `ED25519_PRIVATE_KEY_PKCS8` | `LS0tLS1CRU...` | Base64-encoded PKCS8 DER. **Keep secret.** |
| `AUTHENTIK_URL` | `https://auth.example.com/application/o/certo/` | Authentik provider's *OpenID Configuration Issuer*. Leave empty to disable Authentik sign-in. |
| `AUTHENTIK_CLIENT_ID` / `AUTHENTIK_CLIENT_SECRET` | | From the Authentik provider. **Keep the secret secret.** |
| `AUTHENTIK_ADMIN_GROUP` | `certo-admins` | Authentik group whose members become Certo admins (this is the default). |
| `AUTHENTIK_ISSUER_GROUP` | `certo-issuers` | Authentik group whose members become issuers (this is the default). |
| `AUTHENTIK_ISSUER_PROFILE_ID` | `1` | ID of the organisation issuer Profile that new Authentik staff issue as. |

Generate a key:
```bash
npm run generate:key
```

---

## Sign in with Authentik (staff)

Admins and issuers can sign in with [Authentik](https://goauthentik.io) (OpenID Connect). Recipients never sign in; they get their credentials by email and public link.

**In Authentik**

1. *Applications → Create with provider*, type **OAuth2/OpenID Provider**, client type **Confidential**.
2. Redirect URI (strict): `<PUBLIC_URL>/api/auth/authentik/callback`, e.g. `https://certo.example.com/api/auth/authentik/callback`.
3. **Grant types: make sure "Authorization code" is enabled.** With no grant type allowed, sign-in fails with `invalid_request` (Authentik logs "Invalid grant_type for provider").
4. Keep the default scopes (`openid`, `email`, `profile`). The `profile` scope carries the user's groups.
5. Create the groups `certo-admins` and `certo-issuers` (or your own names, see the env vars) and add staff to them.
6. Copy the provider's *OpenID Configuration Issuer*, client ID and client secret into the `AUTHENTIK_*` env vars.

**How it behaves**

- On every sign-in the Certo role is set from the groups: `certo-admins` → Admin, `certo-issuers` → Issuer. Anyone in neither group is refused.
- First sign-in creates the account, or takes over an existing Certo account with the same email. New Admins/Issuers are added to the issuer Profile in `AUTHENTIK_ISSUER_PROFILE_ID`, so everyone issues as the organisation. A Profile can be shared by many accounts (*Profiles → Login accounts*).
- Accounts that have signed in with Authentik can no longer use password login (or password reset). Accounts created by hand keep password login, on `/admin` only: `/login` and the landing page offer Authentik alone. Keep one local admin as a break-glass account, with an email that does **not** exist in Authentik.
- Removing someone from the groups takes effect at their next sign-in attempt: they are refused, demoted to Recipient and their open sessions end. A session they already have stays valid until it expires (2 hours by default). To cut access immediately, change their role in Certo too.
- Logging out of Certo does not log out of Authentik.

---

## One-time credentials

For certificates written for one person, such as volunteering, use **One-time credential** in the dashboard sidebar. The same entries are under *One-time credentials* in the admin panel, which can also attach a badge image. Each entry has its own title, description and criteria, and does not need an Achievement.

- *Issue and send* signs the credential and emails it to the recipient straight away.
- Editing an entry later (*Edit* in the dashboard's credential list) signs the new text under the same link, ID and issue date. No new email is sent. The recipient's email and the issuer cannot be changed.
- Revoke it from the dashboard or its credential record. Revoked entries can no longer be edited, and entries are never deleted.

To give many people the same text, keep using an Achievement; the Volunteer template works with both.

---

## Docker image

Every push to `main` builds `ghcr.io/alacrity-education/certo-payload` with GitHub Actions (`.github/workflows/docker-image.yml`). It is tagged `latest` and `sha-<commit>`; `v*` git tags also produce version tags. Pull requests are built but not pushed. After the first push, check that the package's visibility in GitHub's package settings is what you want.

```bash
docker run -d --name certo -p 3000:3000 \
  --env-file .env \
  -v certo-media:/app/media \
  ghcr.io/alacrity-education/certo-payload:latest
```

- All configuration is read at runtime; the image contains no secrets.
- Pending database migrations run automatically when the app starts.
- `/app/media` holds uploads. On every start the container also copies its bundled certificate artwork into it, so a volume there always has the artwork of the running release; uploads are left alone. The entrypoint starts as root to do this and to fix the ownership of the volume, then runs the app as the unprivileged `nextjs` user (uid 1001).
- A trailing slash on `PUBLIC_URL` is removed at startup.
- **Never run `npm run dev` or `npm run seed` against the production database.** Development mode pushes schema changes directly. Afterwards the production container stops at startup, waiting on an interactive Payload prompt about it.

---

## Deploying on Coolify

[`docker-compose.coolify.yml`](docker-compose.coolify.yml) runs the image from GHCR against your own PostgreSQL database.

1. **Database.** Use an empty PostgreSQL database, or an existing Certo database (back it up first). Pending migrations run when the app starts, so an existing database is upgraded in place. For a Coolify PostgreSQL resource, use its internal URL as `DATABASE_URL` and turn on *Connect to Predefined Network* for the Certo resource (Advanced settings), or use the database's public URL.
2. **Image access.** While the GHCR package is private, log the Coolify server in once: `docker login ghcr.io` with a GitHub token that has `read:packages`. A public package needs nothing.
3. **Create the resource:** an application from this Git repository with the *Docker Compose* build pack and Docker Compose location `/docker-compose.coolify.yml`. Nothing is built on the server; the image comes from GHCR. Turn **off** Coolify's automatic deployment on push: it would start before GitHub Actions has pushed the new image (step 8 redeploys at the right moment instead). For a new installation, first remove the `external`/`name` lines of the `certo-media` volume, which point at the production volume of badge.alacrity.ro.
4. **Domain:** on the `certo` service, set `https://certo.example.com:3000`. The `:3000` tells Coolify the container's port; visitors use plain `https://certo.example.com`.
5. **Environment variables** (Coolify asks for the required ones):

   | Variable | Value |
   |---|---|
   | `PUBLIC_URL` | The same domain, e.g. `https://certo.example.com`. It is written into every credential, so choose the final domain and do not change it later. |
   | `DATABASE_URL` | `postgresql://user:password@host:5432/database` |
   | `ED25519_PRIVATE_KEY_PKCS8` | The signing key. If credentials were already issued, reuse the key they were signed with; otherwise generate one (see [Environment variables](#environment-variables)). |
   | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Your mail provider. |
   | `AUTHENTIK_*` | See [Sign in with Authentik](#sign-in-with-authentik-staff). Can be added after the first deploy. |

   `PAYLOAD_SECRET` is generated by Coolify (`SERVICE_PASSWORD_64_PAYLOAD`) unless you set it. `CERTO_IMAGE_TAG` (default `latest`) pins a release, e.g. `sha-9d2b9ac`.
6. **Deploy.** On an empty database, open `/admin`: Payload asks for the first user. Give it the Admin role; this is the break-glass local account, so use an email that does not exist in Authentik.
7. **Issuer profile.** In the admin, create the organisation's issuer Profile, then set `AUTHENTIK_ISSUER_PROFILE_ID` to its ID and redeploy.
8. **Automatic redeploys.** Add the repository secrets `COOLIFY_WEBHOOK` (the resource's deploy webhook URL, `https://<coolify>/api/v1/deploy?uuid=<application uuid>`) and `COOLIFY_TOKEN` (a Coolify API token with only the *Deploy* permission). The image workflow then redeploys after every image pushed from `main`.

---

## Key URLs

| URL | What it does |
|---|---|
| `http://localhost:3000` | Public landing page: enter a credential ID to view it |
| `http://localhost:3000/admin` | PayloadCMS admin panel |
| `http://localhost:3000/dashboard` | Issuer / recipient dashboard |
| `http://localhost:3000/credentials/:uid` | Public credential badge page |
| `http://localhost:3000/credentials/:uid/verify` | Cryptographic verification page |
| `http://localhost:3000/api/credentials/uid/:uid` | OBv3 JSON-LD document (`application/ld+json`) |
| `http://localhost:3000/api/credentials/uid/:uid/verify` | Verification JSON API |
| `http://localhost:3000/api/profiles/:id/keys` | Per-issuer public key endpoint |
| `http://localhost:8025` | MailHog web UI (captured emails) |

---

## Available scripts

```bash
npm run dev            # Start dev server with Turbopack
npm run build          # Production build
npm run start          # Serve production build
npm run seed           # Seed demo data (idempotent)
npm run generate:key   # Generate a fresh Ed25519 signing key
npm run generate:types # Regenerate payload-types.ts after schema changes
npm run test:int       # Integration tests (Vitest)
npm run test:e2e       # End-to-end tests (Playwright)
```

---

## Project structure

```
src/
├── app/
│   ├── (frontend)/           # Public Next.js frontend
│   │   ├── layout.tsx         # Navbar shell
│   │   ├── page.tsx           # Landing page
│   │   ├── login/             # Login form
│   │   ├── register/          # Registration form
│   │   ├── credentials/[uid]/ # Public credential badge + verify pages
│   │   └── dashboard/         # Authenticated issuer/recipient dashboard
│   ├── (payload)/            # PayloadCMS admin (auto-managed, do not edit)
│   └── api/
│       ├── issue/             # POST /api/issue — create + sign a credential
│       └── og/credential/     # GET /api/og/credential/:uid — OG image
├── collections/
│   ├── Users.ts
│   ├── Profiles.ts
│   ├── Achievements.ts
│   ├── Credentials.ts
│   └── Media.ts
├── components/
│   ├── badge/                 # CredentialBadge (GSAP)
│   ├── verify/                # VerificationChecks (GSAP)
│   └── dashboard/             # Sidebar, forms, credential list
├── endpoints/
│   ├── credential-uid.ts      # GET uid/:uid, GET uid/:uid/verify, POST revoke, POST resend
│   └── issuer-key.ts          # GET /api/issuer-key
├── lib/
│   ├── auth-utils.ts          # getCurrentUser(), requireAuth()
│   └── credentials/
│       ├── document.ts        # buildUnsignedCredential() — pure OBv3 builder
│       ├── keys.ts            # derivePublicKeyMultibase()
│       └── signing.ts         # buildAndSignCredential(), verifyCredentialJws()
└── payload.config.ts
scripts/
├── generate-key.ts            # Ed25519 key generator
└── seed.ts                    # Demo data seeder
```

---

## Data model

```
Users ──────────┐
                ▼
Profiles ───────────────────────────────────────┐
  isIssuer: bool                                │ issuer
  isRecipient: bool                             │
  publicKeyMultibase: string (auto-derived)     │
                                                │
Achievements ───────────────────────────────────┤
  image: Media                                  │ achievement
  achievementType: Badge | Certificate | …      │
  criteria.narrative: string                    │
                                                ▼
Credentials ← achievement, issuer, recipient (all Profiles)
  uid: uuid (public identifier)
  issuanceDate / expirationDate
  revoked: bool
  verifiableCredential: JSON-LD (signed OBv3)
  jws: compact JWT
```

---

## Credential signing

When a `Credential` is created, the `afterChange` hook:

1. Calls `buildUnsignedCredential()` — assembles the W3C VC + OBv3 JSON-LD document
2. Signs it with `jose` `SignJWT` using the Ed25519 private key → compact JWT
3. Stores the signed document back on the record (via `context: { internal: true }` to bypass the immutability guard)
4. Sends a notification email to the recipient

Verification (`GET /api/credentials/uid/:uid/verify`) checks:
- Revocation status (database flag)
- Expiration date
- Ed25519 signature (public key derived from `ED25519_PRIVATE_KEY_PKCS8`)

Context URLs embedded in every credential:
- `https://www.w3.org/ns/credentials/v2`
- `https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.3.json`

---

## Demo accounts (after `npm run seed`)

| Role | Email | Password |
|---|---|---|
| Admin | admin@certo.local | changeme |
| Issuer | issuer@certo.local | changeme |
| Recipient | alice@example.com | changeme |

> Change all passwords before deploying to production.
