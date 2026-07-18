import type { CredentialTemplate } from '@/templates/types'
import { ClassicPage } from './Page'
import { ClassicPrint } from './Print'

/**
 * Classic template — the original Alacrity OpenBadges look: a centered card on
 * screen and a bordered "Certificate of Achievement" in print.
 */
const classic: CredentialTemplate = {
  id: 'classic',
  name: 'Classic',
  description: 'The original centered card and bordered certificate.',
  Page: ClassicPage,
  Print: ClassicPrint,
}

export default classic
