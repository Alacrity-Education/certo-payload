import React from 'react'
import './styles.css'

export const metadata = {
  description: 'Issue, verify and manage digital credentials using the Open Badges 3.0 standard.',
  title: { default: 'Alacrity OpenBadges', template: '%s | Alacrity OpenBadges' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-base-100">
        <nav className="navbar bg-base-100 border-b border-base-200 px-4 lg:px-8">
          <div className="flex-1">
            <a href="/" className="text-xl font-bold text-primary tracking-tight">Alacrity OpenBadges</a>
          </div>
          <div className="flex-none gap-2">
            <a href="/login" className="btn btn-ghost btn-sm">Sign in</a>
            <a href="/dashboard" className="btn btn-primary btn-sm">Dashboard</a>
          </div>
        </nav>
        {children}
      </body>
    </html>
  )
}
