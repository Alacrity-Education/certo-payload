import React from 'react'
import '../(frontend)/styles.css'

export default function BareLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-base-100 overflow-y-auto">
        {children}
      </body>
    </html>
  )
}
