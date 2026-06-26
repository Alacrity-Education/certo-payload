import type { BasePayload } from 'payload'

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
): Promise<void> {
  const recipientId =
    typeof credentialDoc.recipient === 'object' ? credentialDoc.recipient.id : credentialDoc.recipient

  const recipient = await payload.findByID({ collection: 'profiles', id: recipientId, depth: 0 })
  if (!recipient?.email) return

  // Support contact is the issuer's email (falls back if the issuer has none).
  let supportEmail = FALLBACK_SUPPORT_EMAIL
  const issuerId =
    typeof credentialDoc.issuer === 'object' && credentialDoc.issuer !== null
      ? credentialDoc.issuer.id
      : credentialDoc.issuer
  if (issuerId) {
    const issuer = await payload.findByID({ collection: 'profiles', id: issuerId, depth: 0 })
    if (issuer?.email) supportEmail = issuer.email as string
  }

  const frontendUrl = FRONTEND_URL()
  const credentialUrl = `${frontendUrl}/credentials/${credentialDoc.uid}`
  const achievementName = credentialDoc.name

  const linkedInUrl = `https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=${encodeURIComponent(achievementName)}&organizationId=53115782&certUrl=${encodeURIComponent(credentialUrl)}`

  const subject = `You've received a new credential: ${achievementName}`

  const text = `Congratulations! You have been awarded the "${achievementName}" credential.

View your credential at: ${credentialUrl}

Follow our LinkedIn guide to add this credential to your LinkedIn profile: ${frontendUrl}/linkedin

If you need any support or have any question please contact us at ${supportEmail}

Thank you,
The Alacrity OpenBadges Team`

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>You've Received a New Credential: ${achievementName}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f7;font-family:system-ui,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f7;">
    <tr>
      <td align="center" style="padding:20px;">
        <table style="width:100%;max-width:600px;background:#fff;border-radius:8px;box-shadow:0 4px 8px rgba(0,0,0,.1);">
          <tr>
            <td style="background:#2d3748;padding:24px;text-align:center;border-radius:8px 8px 0 0;">
              <h1 style="margin:0;font-size:24px;color:#fff;font-weight:bold;">Alacrity OpenBadges</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h2 style="margin-top:0;color:#2d3748;">Congratulations!</h2>
              <p style="color:#4a5568;line-height:1.6;">You have been awarded the "<strong>${achievementName}</strong>" credential.</p>
              <p style="text-align:center;margin:32px 0 16px;">
                <a href="${credentialUrl}" style="padding:12px 24px;background:#3182ce;color:#fff;text-decoration:none;font-weight:bold;border-radius:6px;">View Your Credential</a>
              </p>
              <p style="text-align:center;margin:0 0 32px;">
                <a href="${linkedInUrl}" style="padding:12px 24px;background:#0077b5;color:#fff;text-decoration:none;font-weight:bold;border-radius:6px;">Add to LinkedIn</a>
              </p>
              <div style="margin:24px 0;padding:16px;background:#fef9c3;border-radius:6px;text-align:center;color:#92400e;">
                For support, contact <a href="mailto:${supportEmail}" style="color:#92400e;">${supportEmail}</a>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:24px;text-align:center;background:#edf2f7;border-radius:0 0 8px 8px;">
              <p style="margin:0;font-size:12px;color:#718096;">You received this email because you were issued a credential through Alacrity OpenBadges.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`

  await payload.sendEmail({ to: recipient.email as string, subject, text, html })
}
