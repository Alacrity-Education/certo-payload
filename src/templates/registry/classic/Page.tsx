'use client'
import React from 'react'
import { CredentialBadge } from '@/components/badge/CredentialBadge'
import { CredentialActions } from '@/templates/CredentialActions'
import type { CredentialView } from '@/templates/types'

/**
 * Classic browser view — the original card layout, driven by the reusable
 * {@link CredentialBadge} component.
 */
export function ClassicPage({ view }: { view: CredentialView }) {
  return (
    <div className="max-w-2xl mx-auto px-4 py-30">
      <CredentialBadge
        badgeImageUrl={view.achievement.badgeImageUrl}
        achievementName={view.achievement.name}
        description={view.achievement.description}
        criteriaNarrative={view.achievement.criteriaNarrative}
        issuerName={view.issuer.name}
        issuerImageUrl={view.issuer.imageUrl}
        issuerUrl={view.issuer.url}
        recipientName={view.recipient.name}
        issuanceDate={view.issuanceDateISO}
        expirationDate={view.expirationDateISO}
        revoked={view.revoked}
        uid={view.uid}
      />
      <CredentialActions view={view} className="flex justify-center gap-3 flex-wrap mt-8 no-print" />
    </div>
  )
}

export default ClassicPage
