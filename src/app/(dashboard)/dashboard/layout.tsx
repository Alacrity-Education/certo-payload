import React from 'react'
import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth-utils'
import { DashboardSidebar } from '@/components/dashboard/DashboardSidebar'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAuth('/login')

  if (user.role === 'recipient') {
    redirect('/login')
  }

  return (
    <div className="min-h-screen flex">
      <DashboardSidebar role={user.role} userEmail={user.email} />
      <main className="flex-1 p-6 lg:p-8 overflow-y-auto min-h-screen bg-base-200">
        {children}
      </main>
    </div>
  )
}
