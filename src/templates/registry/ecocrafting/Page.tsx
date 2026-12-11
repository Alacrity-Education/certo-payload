import { CredentialActions } from '@/templates/CredentialActions'
import type { CredentialView } from '@/templates/types'
import { Certificate } from './Certificate'
import { PAGE_CSS } from './styles'

/**
 * EcoCrafting browser view — the page *is* the certificate: portrait stack on
 * phones, one A4-proportioned screen on landscape displays.
 */
export function EcoCraftingPage({ view }: { view: CredentialView }) {
  return (
    <>
      <style>{PAGE_CSS}</style>
      <Certificate
        view={view}
        mode="page"
        actions={
          <CredentialActions
            view={view}
            print="browser"
            className="flex flex-wrap justify-center gap-2 no-print"
          />
        }
      />
    </>
  )
}

export default EcoCraftingPage
