import LoginForm from '@/components/auth/LoginForm'
import {
  AUTHENTIK_ERROR_MESSAGES,
  isAuthentikEnabled,
  type AuthentikErrorCode,
} from '@/lib/auth/authentik-settings'

// Rendered per request so Authentik env vars are read at runtime (Docker), not at build.
export const dynamic = 'force-dynamic'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ authentik_error?: string }>
}) {
  const { authentik_error: code } = await searchParams
  const initialError =
    code && Object.hasOwn(AUTHENTIK_ERROR_MESSAGES, code)
      ? AUTHENTIK_ERROR_MESSAGES[code as AuthentikErrorCode]
      : null

  return <LoginForm authentikEnabled={isAuthentikEnabled()} initialError={initialError} />
}
