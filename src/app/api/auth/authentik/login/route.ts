import type { NextRequest } from 'next/server'
import {
  AuthentikLoginError,
  beginAuthentikLogin,
  flowCookieHeader,
  loginErrorUrl,
  redirectResponse,
} from '@/lib/auth/authentik'

export const dynamic = 'force-dynamic'

/**
 * GET /api/auth/authentik/login?next=/dashboard
 * Starts Authentik sign-in: redirects to Authentik's authorize endpoint.
 */
export async function GET(req: NextRequest) {
  try {
    const { redirectTo, flowCookie } = await beginAuthentikLogin(req.nextUrl.searchParams.get('next') ?? '/dashboard')
    return redirectResponse(redirectTo.toString(), [flowCookieHeader(flowCookie)])
  } catch (err) {
    if (err instanceof AuthentikLoginError) return redirectResponse(loginErrorUrl(err.code))
    console.error('Authentik sign-in could not start:', err)
    return redirectResponse(loginErrorUrl('failed'))
  }
}
