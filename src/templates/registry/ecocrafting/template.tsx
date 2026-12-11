import type { CredentialTemplate } from '@/templates/types'
import { EcoCraftingPage } from './Page'
import { EcoCraftingPrint } from './Print'

/**
 * EcoCrafting template — participation certificate for the EcoCrafting
 * programme (Alacrity Education, funded through Kaufland Romania's Start ONG
 * and implemented by Asociatia Act for Tomorrow). The web page and the A4
 * print share one landscape-first layout.
 */
const ecocrafting: CredentialTemplate = {
  id: 'ecocrafting',
  name: 'EcoCrafting',
  description: 'Participation certificate for EcoCrafting (Start ONG, Kaufland Romania).',
  Page: EcoCraftingPage,
  Print: EcoCraftingPrint,
}

export default ecocrafting
