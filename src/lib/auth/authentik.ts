import { createHash, randomBytes } from 'crypto'
import { jwtVerify, SignJWT } from 'jose'
import * as oidc from 'openid-client'
import { createLocalReq, getFieldsToSign, jwtSign, type Payload, type PayloadRequest, type Where } from 'payload'
import { addSessionToUser, generatePayloadCookie } from 'payload/shared'
import type { User } from '@/payload-types'
import {
  AuthentikLoginError,
  getAuthentikSettings,
  type AuthentikErrorCode,
  type AuthentikSettings,
  type Role,
} from './authentik-settings'

export { AuthentikLoginError, AUTHENTIK_ERROR_MESSAGES, isAuthentikEnabled } from './authentik-settings'

/**
 * Authentik single sign-on (OpenID Connect, authorization code + PKCE) for staff.
 *
 * Flow:
 *  1. GET /api/auth/authentik/login  → redirect to Authentik, with state/nonce/PKCE
 *     kept in a short-lived signed cookie.
 *  2. GET /api/auth/authentik/callback → exchange the code, read the user's
 *     Authentik groups, find/create/update the Certo user, and start a regular
 *     Payload session (same `payload-token` cookie as password login).
 *
 * Roles come from Authentik groups on every sign-in: AUTHENTIK_ADMIN_GROUP → admin,
 * AUTHENTIK_ISSUER_GROUP → issuer. Anyone in neither group is refused.
 */

// ---------------------------------------------------------------------------
// OIDC client configuration (discovery is cached per process)
// ---------------------------------------------------------------------------

let cachedConfig: { key: string; promise: Promise<oidc.Configuration> } | null = null

function isLocalHttp(url: URL): boolean {
  return url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
}

function getClientConfig(settings: AuthentikSettings): Promise<oidc.Configuration> {
  const key = `${settings.url}|${settings.clientId}|${settings.clientSecret}`
  if (cachedConfig?.key !== key) {
    const server = new URL(settings.url)
    const promise = oidc
      .discovery(server, settings.clientId, settings.clientSecret, undefined, {
        // Plain http is only accepted for a local Authentik (development).
        execute: isLocalHttp(server) ? [oidc.allowInsecureRequests] : [],
      })
      .catch((err) => {
        cachedConfig = null
        throw err
      })
    cachedConfig = { key, promise }
  }
  return cachedConfig.promise
}

const publicUrl = () =>
  (process.env.PUBLIC_URL || process.env.PAYLOAD_PUBLIC_SERVER_URL || 'http://localhost:3000').replace(/\/+$/, '')

export const CALLBACK_PATH = '/api/auth/authentik/callback'
const callbackUrl = () => `${publicUrl()}${CALLBACK_PATH}`

/** Absolute URL on this site (for redirects). */
export const siteUrl = (path: string) => new URL(path, `${publicUrl()}/`).toString()

/** Where failed sign-ins land; the login page turns the code into a message. */
export const loginErrorUrl = (code: AuthentikErrorCode) => siteUrl(`/login?authentik_error=${code}`)

const FLOW_COOKIE_PATH = '/api/auth/authentik'

export function flowCookieHeader(value: string | null): string {
  const secure = publicUrl().startsWith('https://') ? '; Secure' : ''
  const maxAge = value ? FLOW_TTL_SECONDS : 0
  return `${FLOW_COOKIE}=${value ?? ''}; Path=${FLOW_COOKIE_PATH}; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`
}

export function redirectResponse(location: string, cookies: string[] = []): Response {
  const headers = new Headers({ Location: location, 'Cache-Control': 'no-store' })
  for (const cookie of cookies) headers.append('Set-Cookie', cookie)
  return new Response(null, { status: 303, headers })
}

/** Only same-site relative paths are allowed as post-login destinations. */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) {
    return '/dashboard'
  }
  return next
}

// ---------------------------------------------------------------------------
// Flow cookie: state, nonce and PKCE verifier between redirect and callback
// ---------------------------------------------------------------------------

export const FLOW_COOKIE = 'certo-authentik-flow'
export const FLOW_TTL_SECONDS = 600

interface FlowState {
  state: string
  nonce: string
  verifier: string
  next: string
}

function flowKey(): Uint8Array {
  const secret = process.env.PAYLOAD_SECRET
  if (!secret) throw new Error('PAYLOAD_SECRET is not set')
  return createHash('sha256').update(`certo:authentik-flow:${secret}`).digest()
}

async function sealFlow(flow: FlowState): Promise<string> {
  return new SignJWT({ ...flow })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${FLOW_TTL_SECONDS}s`)
    .sign(flowKey())
}

async function openFlow(value: string | undefined): Promise<FlowState> {
  if (!value) throw new AuthentikLoginError('expired', 'Missing flow cookie')
  try {
    const { payload } = await jwtVerify(value, flowKey(), { algorithms: ['HS256'] })
    const { state, nonce, verifier, next } = payload as Partial<FlowState>
    if (!state || !nonce || !verifier) throw new Error('incomplete flow cookie')
    return { state, nonce, verifier, next: safeNextPath(next) }
  } catch {
    throw new AuthentikLoginError('expired', 'Invalid or expired flow cookie')
  }
}

// ---------------------------------------------------------------------------
// Step 1: redirect to Authentik
// ---------------------------------------------------------------------------

export async function beginAuthentikLogin(next: string): Promise<{ redirectTo: URL; flowCookie: string }> {
  const settings = getAuthentikSettings()
  if (!settings) throw new AuthentikLoginError('not_configured')

  const config = await getClientConfig(settings)
  const verifier = oidc.randomPKCECodeVerifier()
  const flow: FlowState = {
    state: oidc.randomState(),
    nonce: oidc.randomNonce(),
    verifier,
    next: safeNextPath(next),
  }

  const redirectTo = oidc.buildAuthorizationUrl(config, {
    redirect_uri: callbackUrl(),
    scope: 'openid email profile',
    code_challenge: await oidc.calculatePKCECodeChallenge(verifier),
    code_challenge_method: 'S256',
    state: flow.state,
    nonce: flow.nonce,
  })

  return { redirectTo, flowCookie: await sealFlow(flow) }
}

// ---------------------------------------------------------------------------
// Step 2: callback → user → Payload session
// ---------------------------------------------------------------------------

export function roleFromGroups(groups: unknown, settings: AuthentikSettings): Role | null {
  const names = Array.isArray(groups) ? groups.map(String) : []
  if (names.includes(settings.adminGroup)) return 'admin'
  if (names.includes(settings.issuerGroup)) return 'issuer'
  return null
}

export async function completeAuthentikLogin({
  payload,
  search,
  flowCookie,
}: {
  payload: Payload
  /** Query string of the callback request, including the leading "?". */
  search: string
  flowCookie: string | undefined
}): Promise<{ sessionCookie: string; next: string }> {
  const settings = getAuthentikSettings()
  if (!settings) throw new AuthentikLoginError('not_configured')

  const flow = await openFlow(flowCookie)
  const config = await getClientConfig(settings)

  // Rebuild the callback URL from PUBLIC_URL (not the request host) so that the
  // redirect_uri sent to the token endpoint matches the one registered in
  // Authentik, even behind a reverse proxy.
  let tokens: Awaited<ReturnType<typeof oidc.authorizationCodeGrant>>
  try {
    tokens = await oidc.authorizationCodeGrant(config, new URL(`${callbackUrl()}${search}`), {
      pkceCodeVerifier: flow.verifier,
      expectedState: flow.state,
      expectedNonce: flow.nonce,
      idTokenExpected: true,
    })
  } catch (err) {
    if (err instanceof oidc.AuthorizationResponseError) {
      throw new AuthentikLoginError('cancelled', `${err.error}: ${err.error_description ?? ''}`)
    }
    throw err
  }

  const idClaims = tokens.claims()
  if (!idClaims) throw new AuthentikLoginError('failed', 'No ID token claims')

  // Authentik includes profile/email claims in the ID token by default, but the
  // provider can be configured not to; fall back to the userinfo endpoint.
  let claims: Record<string, unknown> = idClaims
  if (!idClaims.email || !Array.isArray(idClaims.groups)) {
    const userInfo = await oidc.fetchUserInfo(config, tokens.access_token, idClaims.sub)
    claims = { ...userInfo, ...idClaims, email: idClaims.email ?? userInfo.email, groups: idClaims.groups ?? userInfo.groups }
  }

  const email = typeof claims.email === 'string' ? claims.email.trim().toLowerCase() : ''
  if (!email) throw new AuthentikLoginError('no_email')

  const req = await createLocalReq({}, payload)
  const user = await upsertStaffUser(payload, req, settings, {
    sub: idClaims.sub,
    email,
    role: roleFromGroups(claims.groups, settings),
  })

  return { sessionCookie: await startPayloadSession(payload, req, user.id), next: flow.next }
}

async function findUser(payload: Payload, req: PayloadRequest, where: Where) {
  const { docs } = await payload.find({
    collection: 'users',
    where,
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  })
  return docs[0] as User | undefined
}

async function upsertStaffUser(
  payload: Payload,
  req: PayloadRequest,
  settings: AuthentikSettings,
  { sub, email, role }: { sub: string; email: string; role: Role | null },
): Promise<User> {
  let user = await findUser(payload, req, { authentikSub: { equals: sub } })

  if (!user) {
    // First Authentik sign-in: adopt an existing account with the same email.
    const byEmail = await findUser(payload, req, { email: { equals: email } })
    if (byEmail?.authentikSub && byEmail.authentikSub !== sub) {
      throw new AuthentikLoginError('account_conflict', `Email ${email} is linked to another Authentik subject`)
    }
    // Only adopt it once we know the person is staff, so a non-staff Authentik
    // account can never take over (and lock out) a local account.
    if (byEmail && role) user = byEmail
  }

  if (!role) {
    // Removed from the staff groups: demote and end any sessions still open,
    // so an Authentik-managed account never keeps stale staff access.
    if (user?.authentikSub) {
      await payload.update({
        collection: 'users',
        id: user.id,
        data: { role: 'recipient', sessions: [] },
        overrideAccess: true,
        req,
      })
    }
    throw new AuthentikLoginError('not_allowed', `${email} is not in ${settings.adminGroup} or ${settings.issuerGroup}`)
  }

  if (user) {
    const data: Partial<User> = { role, authentikSub: sub }
    if (user.email !== email && !(await findUser(payload, req, { email: { equals: email } }))) {
      data.email = email // keep the email in step with Authentik when it changes
    }
    user = (await payload.update({
      collection: 'users',
      id: user.id,
      data,
      overrideAccess: true,
      req,
    })) as User
  } else {
    user = (await payload.create({
      collection: 'users',
      data: {
        email,
        role,
        authentikSub: sub,
        // Required by Payload's local auth; never shown to anyone, and password
        // login is refused for Authentik accounts anyway (Users beforeLogin hook).
        password: randomBytes(32).toString('base64url'),
      },
      overrideAccess: true,
      req,
    })) as User
  }

  await ensureIssuerProfile(payload, req, settings, user)
  return user
}

/** Adds new staff to the shared organisation issuer profile, if configured. */
async function ensureIssuerProfile(
  payload: Payload,
  req: PayloadRequest,
  settings: AuthentikSettings,
  user: User,
): Promise<void> {
  if (!settings.issuerProfileId) return

  const { totalDocs } = await payload.count({
    collection: 'profiles',
    where: { and: [{ user: { equals: user.id } }, { isIssuer: { equals: true } }] },
    overrideAccess: true,
    req,
  })
  if (totalDocs > 0) return // already issues as some profile; leave admin choices alone

  const profile = await payload.findByID({
    collection: 'profiles',
    id: settings.issuerProfileId,
    depth: 0,
    overrideAccess: true,
    disableErrors: true,
    req,
  })
  if (!profile?.isIssuer) {
    payload.logger.warn(
      `AUTHENTIK_ISSUER_PROFILE_ID=${settings.issuerProfileId} is not an issuer profile; ${user.email} was not linked to one`,
    )
    return
  }

  const linked = (profile.user ?? []).map((u) => (typeof u === 'object' ? u.id : u))
  await payload.update({
    collection: 'profiles',
    id: profile.id,
    data: { user: [...linked, user.id] },
    overrideAccess: true,
    req,
  })
}

/**
 * Starts a session exactly like Payload's own login operation does (session
 * entry + signed JWT + `payload-token` cookie), so logout, session expiry and the
 * admin panel behave the same as for password logins.
 */
async function startPayloadSession(payload: Payload, req: PayloadRequest, userId: number): Promise<string> {
  const collectionConfig = payload.collections.users.config
  const user = await payload.db.findOne<{ id: number; email: string }>({
    collection: 'users',
    where: { id: { equals: userId } },
    req,
  })
  if (!user) throw new AuthentikLoginError('failed', `User ${userId} vanished during sign-in`)

  const typedUser = user as unknown as Parameters<typeof addSessionToUser>[0]['user']
  const { sid } = await addSessionToUser({ collectionConfig, payload, req, user: typedUser })
  const fieldsToSign = getFieldsToSign({
    collectionConfig,
    email: String(user.email),
    sid,
    user: { ...typedUser, collection: 'users' } as PayloadRequest['user'],
  })
  const { token } = await jwtSign({
    fieldsToSign,
    secret: payload.secret,
    tokenExpiration: collectionConfig.auth.tokenExpiration,
  })

  return generatePayloadCookie({
    collectionAuthConfig: collectionConfig.auth,
    cookiePrefix: payload.config.cookiePrefix,
    token,
  })
}
