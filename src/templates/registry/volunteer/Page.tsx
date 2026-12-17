import { CredentialActions } from '@/templates/CredentialActions'
import type { CredentialView } from '@/templates/types'
import { Certificate } from './Certificate'
import { PAGE_CSS } from './styles'

/**
 * Volunteer certificate, browser view: the page is the certificate. Stacked on
 * phones, one A4-proportioned screen on landscape displays.
 */
export function VolunteerPage({ view }: { view: CredentialView }) {
  return (
    <div className="vol-pagebox">
      <style>{PAGE_CSS}</style>
      <Certificate
        view={view}
        mode="page"
        actions={<CredentialActions view={view} print="browser" className="vol-actions__grid no-print" />}
      />
    </div>
  )
}

export default VolunteerPage
