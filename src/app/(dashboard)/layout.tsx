import React from 'react'
import '../(frontend)/styles.css'

export default function DashboardGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-base-200">
        {children}
      </body>
    </html>
  )
}
