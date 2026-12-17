import type { CredentialTemplate } from '@/templates/types'
import { VolunteerPage } from './Page'
import { VolunteerPrint } from './Print'

/**
 * Volunteer template: Alacrity Education's certificate of volunteering, for
 * any volunteer programme. Styled after alacrity.education (brand purples,
 * Lexend Deca and Lexend, the line-drawn raven). The web page and the A4 print
 * share one landscape-first layout.
 */
const volunteer: CredentialTemplate = {
  id: 'volunteer',
  name: 'Volunteer',
  description: 'Alacrity Education certificate of volunteering, for any volunteer programme.',
  Page: VolunteerPage,
  Print: VolunteerPrint,
}

export default volunteer
