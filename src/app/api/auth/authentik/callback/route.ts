import type { NextRequest } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import {
  AuthentikLoginError,
  completeAuthentikLogin,
  FLOW_COOKIE,
  flowCookieHeader,
  loginErrorUrl,
  redirectResponse,
  siteUrl,
} from '@/lib/auth/authentik'

export const dynamic = 'force-dynamic'

/**
 * GET /api/auth/authentik/callback?code=…&state=…
 * Authentik redirects here after sign-in. On success the user gets a normal
 * Payload session cookie and is sent on to where they started.
 */
export async function GET(req: NextRequest) {
  const payload = await getPayload({ config })
  const clearFlow = flowCookieHeader(null)

  try {
    const { sessionCookie, next } = await completeAuthentikLogin({
      payload,
      search: req.nextUrl.search,
      flowCookie: req.cookies.get(FLOW_COOKIE)?.value,
    })
    return redirectResponse(siteUrl(next), [sessionCookie, clearFlow])
  } catch (err) {
    if (err instanceof AuthentikLoginError && err.code !== 'failed') {
      payload.logger.warn(`Authentik sign-in refused (${err.code}): ${err.message}`)
      return redirectResponse(loginErrorUrl(err.code), [clearFlow])
    }
    payload.logger.error({ err, msg: 'Authentik sign-in failed' })
    return redirectResponse(loginErrorUrl('failed'), [clearFlow])
  }
}
