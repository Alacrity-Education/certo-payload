'use client'
import React, { useState } from 'react'
import { usePathname } from 'next/navigation'

interface Props {
  role: 'admin' | 'issuer' | 'recipient'
  userEmail: string
}

const navItems = [
  { href: '/dashboard', label: 'Overview', icon: '◈', exact: true, roles: ['admin', 'issuer'] },
  { href: '/dashboard/issue', label: 'Issue credential', icon: '+', exact: false, roles: ['admin', 'issuer'] },
  { href: '/admin/collections/one-time-credentials/create', label: 'One-time credential', icon: '✎', exact: false, roles: ['admin', 'issuer'] },
  { href: '/dashboard/credentials', label: 'Credentials', icon: '⊟', exact: false, roles: ['admin', 'issuer'] },
  { href: '/dashboard/achievements', label: 'Achievements', icon: '◉', exact: false, roles: ['admin', 'issuer'] },
  { href: '/dashboard/users', label: 'Users', icon: '◎', exact: false, roles: ['admin'] },
] as const

export function DashboardSidebar({ role, userEmail }: Props) {
  const pathname = usePathname()
  const [signingOut, setSigningOut] = useState(false)

  async function logout() {
    setSigningOut(true)
    await fetch('/api/users/logout', { method: 'POST' })
    // Hard navigation: dashboard is in (dashboard) root layout, home is in (frontend)
    window.location.href = '/'
  }

  const visible = navItems.filter(l => (l.roles as readonly string[]).includes(role))

  function isActive(href: string, exact: boolean) {
    if (exact) return pathname === href
    if (href === '/dashboard/issue' && pathname.startsWith('/dashboard/issue/')) return false
    return pathname === href || pathname.startsWith(href + '/')
  }

  return (
    <aside className="w-56 flex-shrink-0 bg-base-100 border-r border-base-300 flex flex-col print-hide">
      <div className="p-4 border-b border-base-300">
        <a href="/" className="text-xl font-bold text-primary tracking-tight">Alacrity OpenBadges</a>
      </div>

      <nav className="flex-1 p-3 space-y-0.5">
        {visible.map(link => {
          const active = isActive(link.href, link.exact)
          return (
            <a
              key={link.href}
              href={link.href}
              className={`flex items-center gap-3 px-3 py-2 rounded-btn text-sm font-medium transition-colors ${
                active
                  ? 'bg-primary text-primary-content'
                  : 'text-base-content/70 hover:bg-base-200 hover:text-base-content'
              }`}
            >
              <span className="text-base leading-none w-4 text-center shrink-0">{link.icon}</span>
              {link.label}
            </a>
          )
        })}
      </nav>

      <div className="p-3 border-t border-base-300">
        <div className="px-3 py-1 mb-1">
          <p className="text-xs text-base-content/40 truncate">{userEmail}</p>
          <span className="badge badge-outline badge-xs mt-0.5 capitalize">{role}</span>
        </div>
        <button
          onClick={logout}
          disabled={signingOut}
          className="w-full btn btn-ghost btn-sm justify-start text-base-content/60"
        >
          {signingOut ? <span className="loading loading-spinner loading-xs" /> : 'Sign out'}
        </button>
      </div>
    </aside>
  )
}
