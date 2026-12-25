import React from 'react'
import './styles.css'

export const metadata = {
  description: 'View and verify digital credentials issued by Alacrity.',
  title: { default: 'Alacrity OpenBadges', template: '%s | Alacrity OpenBadges' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-base-100">{children}</body>
    </html>
  )
}
