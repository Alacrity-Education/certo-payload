import type { CredentialView } from '@/templates/types'
import { Certificate } from './Certificate'
import { PRINT_CSS } from './styles'

/**
 * Volunteer certificate, print layout: the same certificate locked to A4
 * landscape (297 x 210 mm when printed), without the action buttons.
 */
export function VolunteerPrint({ view }: { view: CredentialView }) {
  return (
    <div className="print-certificate vol-printbox">
      <style>{PRINT_CSS}</style>
      <Certificate view={view} mode="print" />
    </div>
  )
}

export default VolunteerPrint
