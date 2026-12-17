import type { CredentialView } from '@/templates/types'
import { RavenLines, RavenMark } from './Raven'

/**
 * The Alacrity volunteer certificate, shared by the web page and the print
 * layout. Every variable word comes from the {@link CredentialView}: the
 * volunteer, the activity (achievement name, description and criteria), the
 * issuing organisation and the date. Nothing about a particular project is
 * hard-coded, so one template serves every volunteer programme.
 *
 * `actions` (web page only) sits under the text, above the footer band.
 */
export function Certificate({
  view,
  mode,
  actions,
}: {
  view: CredentialView
  mode: 'page' | 'print'
  actions?: React.ReactNode
}) {
  const { achievement, issuer, recipient } = view
  const state = view.revoked ? 'revoked' : view.expired ? 'expired' : 'valid'
  // Long names step down in size so they still fit on two lines in print.
  const nameLength = recipient.name.length
  const nameSize = nameLength > 34 ? 'xl' : nameLength > 22 ? 'l' : 'm'

  return (
    <article className={`vol vol--${mode}`}>
      <div className="vol-art" aria-hidden="true">
        <RavenLines className="vol-raven" />
      </div>

      <div className="vol-top">
        <div className="vol-lockup">
          <RavenMark className="vol-lockup__mark" />
          <span className="vol-lockup__bar" aria-hidden="true" />
          <span className="vol-lockup__name">
            Alacrity
            <br />
            Education
          </span>
        </div>
      </div>

      <div className="vol-main">
        <h1 className="vol-title">Certificate of volunteering</h1>
        <p className="vol-name" data-size={nameSize}>
          {recipient.name}
        </p>
        <p className="vol-lead">volunteered with {issuer.name} for</p>
        <p className="vol-activity">{achievement.name}</p>
        {achievement.description && <p className="vol-desc">{achievement.description}</p>}
        {achievement.criteriaNarrative && (
          <p className="vol-criteria">{achievement.criteriaNarrative}</p>
        )}
        {actions && <div className="vol-actions">{actions}</div>}
      </div>

      <div className="vol-band">
        <div className="vol-band__item vol-band__issuer">
          <p className="vol-band__k">Issued by</p>
          <p className="vol-band__v">{issuer.name}</p>
        </div>
        <div className="vol-band__item vol-band__date">
          <p className="vol-band__k">Date of issue</p>
          <p className="vol-band__v">{view.issuanceDateLabel}</p>
        </div>
        <div className="vol-qr">
          {view.qrDataUrl && (
            <div className="vol-qr__box">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={view.qrDataUrl} alt="QR code linking to the verification page" />
            </div>
          )}
          <div className="vol-qr__info">
            <p className="vol-band__v">Scan to verify</p>
            <span className="vol-status" data-state={state}>
              <span className="vol-status__dot" aria-hidden="true" />
              {view.statusLabel}
            </span>
            <p className="vol-band__k vol-qr__id" title={`Credential ID ${view.uid}`}>
              ID {view.uid.slice(0, 8)}
            </p>
          </div>
        </div>
      </div>
    </article>
  )
}
