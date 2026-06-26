import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import type { User } from '@/payload-types'

export async function getCurrentUser(): Promise<User | null> {
  const payload = await getPayload({ config })
  const headersList = await headers()
  const { user } = await payload.auth({ headers: headersList })
  return (user as User) ?? null
}

export async function requireAuth(to = '/login'): Promise<User> {
  const user = await getCurrentUser()
  if (!user) redirect(to)
  return user
}
