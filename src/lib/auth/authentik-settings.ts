import type { User } from '@/payload-types'

/**
 * Authentik settings and user-facing error codes. Kept free of heavy imports so
 * pages and admin components can check whether Authentik sign-in is enabled.
 */

export type Role = User['role']

export interface AuthentikSettings {
  /** OIDC issuer URL of the Authentik application, e.g. https://auth.example.com/application/o/certo/ */
  url: string
  clientId: string
  clientSecret: string
  adminGroup: string
  issuerGroup: string
  /** Issuer (organisation) Profile that new Authentik staff are added to. */
  issuerProfileId: number | null
}

export function getAuthentikSettings(): AuthentikSettings | null {
  const url = process.env.AUTHENTIK_URL?.trim()
  const clientId = process.env.AUTHENTIK_CLIENT_ID?.trim()
  const clientSecret = process.env.AUTHENTIK_CLIENT_SECRET?.trim()
  if (!url || !clientId || !clientSecret) return null

  const profileId = Number(process.env.AUTHENTIK_ISSUER_PROFILE_ID)
  return {
    url,
    clientId,
    clientSecret,
    adminGroup: process.env.AUTHENTIK_ADMIN_GROUP?.trim() || 'certo-admins',
    issuerGroup: process.env.AUTHENTIK_ISSUER_GROUP?.trim() || 'certo-issuers',
    issuerProfileId: Number.isInteger(profileId) && profileId > 0 ? profileId : null,
  }
}

export const isAuthentikEnabled = (): boolean => getAuthentikSettings() !== null

/** Error codes shown to the user on /login (see AUTHENTIK_ERROR_MESSAGES). */
export type AuthentikErrorCode =
  | 'not_configured'
  | 'expired'
  | 'cancelled'
  | 'not_allowed'
  | 'no_email'
  | 'account_conflict'
  | 'failed'

export const AUTHENTIK_ERROR_MESSAGES: Record<AuthentikErrorCode, string> = {
  not_configured: 'Authentik sign-in is not configured on this server.',
  expired: 'Your sign-in attempt expired. Please try again.',
  cancelled: 'Sign-in with Authentik was cancelled or refused.',
  not_allowed:
    'Your Authentik account is not in a Certo staff group. Ask an administrator for access.',
  no_email: 'Authentik did not share your email address. Ask an administrator to check the "email" scope.',
  account_conflict:
    'Your email is already linked to a different Authentik account. Ask an administrator for help.',
  failed: 'Sign-in with Authentik failed. Please try again.',
}

export class AuthentikLoginError extends Error {
  constructor(
    public code: AuthentikErrorCode,
    message?: string,
  ) {
    super(message ?? code)
    this.name = 'AuthentikLoginError'
  }
}
