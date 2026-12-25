import type { BasePayload, PayloadRequest } from 'payload'

const FRONTEND_URL = () => process.env.PUBLIC_URL || process.env.PAYLOAD_PUBLIC_SERVER_URL || 'http://localhost:3000'

const FALLBACK_SUPPORT_EMAIL = 'hello@schroedinger-hat.org'

export async function sendCredentialEmail(
  credentialDoc: {
    id: number | string
    uid?: string | null
    name: string
    recipient: number | string | { id: number | string }
    issuer?: number | string | { id: number | string } | null
  },
  payload: BasePayload,
  req?: PayloadRequest,
): Promise<void> {
  const recipientId =
    typeof credentialDoc.recipient === 'object' ? credentialDoc.recipient.id : credentialDoc.recipient

  const recipient = await payload.findByID({ collection: 'profiles', id: recipientId, depth: 0, req })
  if (!recipient?.email) return

  // Support contact is the issuer's email (falls back if the issuer has none).
  let supportEmail = FALLBACK_SUPPORT_EMAIL
  const issuerId =
    typeof credentialDoc.issuer === 'object' && credentialDoc.issuer !== null
      ? credentialDoc.issuer.id
      : credentialDoc.issuer
  if (issuerId) {
    const issuer = await payload.findByID({ collection: 'profiles', id: issuerId, depth: 0, req })
    if (issuer?.email) supportEmail = issuer.email as string
  }

  const frontendUrl = FRONTEND_URL()
  const credentialUrl = `${frontendUrl}/credentials/${credentialDoc.uid}`
  const achievementName = credentialDoc.name

  const linkedInOrgId = process.env.LINKEDIN_ORG_ID || '86409175'
  const linkedInUrl = `https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=${encodeURIComponent(achievementName)}&organizationId=${encodeURIComponent(linkedInOrgId)}&certUrl=${encodeURIComponent(credentialUrl)}&certId=${encodeURIComponent(String(credentialDoc.uid ?? credentialDoc.id))}`

  const subject = `You've received a new credential: ${achievementName}`

  const text = `Congratulations! You have been awarded the "${achievementName}" credential.

View your credential:
${credentialUrl}

Add it to your LinkedIn profile:
${linkedInUrl}

If you need any support or have any questions, contact us at ${supportEmail}.

Thank you,
The Alacrity OpenBadges Team`

  await payload.sendEmail({ to: recipient.email as string, subject, text })
}
