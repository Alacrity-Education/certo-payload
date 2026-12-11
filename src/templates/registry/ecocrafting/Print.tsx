import type { CredentialView } from '@/templates/types'
import { Certificate } from './Certificate'
import { PRINT_CSS } from './styles'

/**
 * EcoCrafting print layout — the same certificate, locked to the A4 landscape
 * layout (297 x 210 mm when printed), without the action buttons.
 */
export function EcoCraftingPrint({ view }: { view: CredentialView }) {
  return (
    <div className="print-certificate eco-printbox">
      <style>{PRINT_CSS}</style>
      <Certificate view={view} mode="print" />
    </div>
  )
}

export default EcoCraftingPrint
