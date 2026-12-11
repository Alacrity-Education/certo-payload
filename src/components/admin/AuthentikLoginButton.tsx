import { Button } from '@payloadcms/ui'
import { isAuthentikEnabled } from '@/lib/auth/authentik-settings'

/** Shown under the Payload admin login form when Authentik is configured. */
export function AuthentikLoginButton() {
  if (!isAuthentikEnabled()) return null

  return (
    <div className="authentik-login">
      <Button el="anchor" url="/api/auth/authentik/login?next=/admin" buttonStyle="secondary" size="large">
        Sign in with Authentik
      </Button>
    </div>
  )
}
