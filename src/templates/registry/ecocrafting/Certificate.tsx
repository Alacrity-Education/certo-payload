import type { CredentialView } from '@/templates/types'
import { ASSETS } from './styles'

/**
 * The EcoCrafting certificate body, shared by the web page and the print
 * layout. Pure markup: all variable text comes from the {@link CredentialView};
 * everything else is the fixed programme attribution (Start ONG / Kaufland
 * Romania / Act for Tomorrow).
 *
 * `actions` (web page only) sits under the text, above the footer row.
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
  const shortId = view.uid.slice(0, 8)

  return (
    <article className={`eco eco--${mode}`}>
      {/* eslint-disable @next/next/no-img-element */}
      <header className="eco-band">
        <img className="eco-band__mark" src={ASSETS.startOng} alt="Start ONG by Kaufland" width={640} height={487} />
        <div className="eco-band__main">
          <div>
            <p className="eco-band__label">Project funded through Start ONG</p>
            <p className="eco-band__desc">
              Start ONG is the simplest community funding tool, launched by Kaufland Romania and
              implemented by the Act for Tomorrow Association
            </p>
            <p className="eco-band__url">
              <a href="https://www.startong.ro">www.startong.ro</a>
            </p>
          </div>
          <div className="eco-band__logos">
            <img className="eco-aft" src={ASSETS.aft} alt="Act for Tomorrow" width={420} height={172} />
            <img className="eco-kau" src={ASSETS.kaufland} alt="Kaufland" width={360} height={173} />
          </div>
        </div>
      </header>

      <main className="eco-body">
        <div className="eco-col-art">
          <img className="eco-art" src={ASSETS.artwork} alt="" width={1400} height={1505} />
        </div>

        <div className="eco-col-main">
          <img className="eco-logo" src={ASSETS.logo} alt="EcoCrafting" width={1400} height={340} />
          <h1 className="eco-title">CERTIFICATE</h1>
          <p className="eco-kicker">OF PARTICIPATION</p>
          <p className="eco-lead">This certificate is awarded to</p>
          <p className="eco-name">{recipient.name}</p>
          <span className="eco-underline" aria-hidden="true" />
          <p className="eco-text">
            for participating in <b>{achievement.name}</b>.
          </p>
          {achievement.description && <p className="eco-detail">{achievement.description}</p>}
          {achievement.criteriaNarrative && (
            <p className="eco-detail eco-detail--criteria">
              <b>Criteria: </b>
              {achievement.criteriaNarrative}
            </p>
          )}

          {actions && (
            <nav className="eco-actions" aria-label="Actions">
              {actions}
            </nav>
          )}
        </div>

        {/* Footer band: issuer, date of issue and verification on one line */}
        <div className="eco-foot">
          <div className="eco-org">
            <img src={issuer.imageUrl ?? ASSETS.alacrity} alt="" width={220} height={245} />
            <div>
              <p className="eco-org__k">Issued by</p>
              <p className="eco-org__n">{issuer.name}</p>
            </div>
          </div>
          <div className="eco-sig">
            <p className="eco-sig__label">Date of issue</p>
            <p className="eco-sig__value">{view.issuanceDateLabel}</p>
          </div>
          <div className="eco-qr">
            {view.qrDataUrl && (
              <div className="eco-qr__box">
                <img src={view.qrDataUrl} alt="Verify this credential" />
              </div>
            )}
            <div className="eco-qr__info">
              <p className="eco-qr__k">Scan to verify</p>
              <span className="eco-status" data-state={state}>
                <span className="eco-status__dot" aria-hidden="true" />
                {view.statusLabel}
              </span>
              <p className="eco-qr__id" title="Credential ID">
                ID {shortId}
              </p>
            </div>
          </div>
        </div>

        <p className="eco-fineprint">
          Start ONG is the simplest community funding tool, launched by Kaufland Romania and
          implemented by the Act for Tomorrow Association ·{' '}
          <a href="https://www.startong.ro">www.startong.ro</a>
        </p>
      </main>
      {/* eslint-enable @next/next/no-img-element */}
    </article>
  )
}
