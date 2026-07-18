import type { CredentialTemplate } from '@/templates/types'
import { ModernPage } from './Page'
import AirboxBootcampPrint from './Print'

/**
 * Modern template — a contemporary teal-accented look: a two-column hero on
 * screen and a certificate with a vertical accent band in print.
 */
const modern: CredentialTemplate = {
  id: 'airboxb',
  name: 'AirBox Bootcamp',
  description: 'The template for AirBox Bootcamp Certificates',
  Page: ModernPage,
  Print: AirboxBootcampPrint,
}

export default modern
