import { redirect } from 'next/navigation'

// User accounts are created by administrators only.
export default function RegisterPage() {
  redirect('/login')
}
