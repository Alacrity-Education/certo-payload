import { redirect } from 'next/navigation'

export default function BulkIssuePage() {
  redirect('/dashboard/issue?mode=bulk')
}
