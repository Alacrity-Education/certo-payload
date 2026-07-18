import type { CredentialTemplate } from '@/templates/types'
import { ModernPage } from './Page'
import { ModernPrint } from './Print'

/**
 * Modern template — a contemporary teal-accented look: a two-column hero on
 * screen and a certificate with a vertical accent band in print.
 */
const modern: CredentialTemplate = {
  id: 'modern',
  name: 'Modern',
  description: 'Teal-accented two-column hero and banded certificate.',
  Page: ModernPage,
  Print: ModernPrint,
}

export default modern
