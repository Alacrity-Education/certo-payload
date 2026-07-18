import type { CredentialTemplate } from './types'
import manifest from './manifest'

/** Template used when an achievement has no (or an unknown) template selected. */
export const DEFAULT_TEMPLATE_ID = 'classic'

const byId = new Map<string, CredentialTemplate>()
for (const t of manifest) {
  if (byId.has(t.id)) throw new Error(`Duplicate credential template id: "${t.id}"`)
  byId.set(t.id, t)
}

/** All registered templates, in manifest order. */
export function listTemplates(): CredentialTemplate[] {
  return manifest
}

/**
 * Resolve a template by id, falling back to the default template (and, if that
 * is somehow missing, the first registered template) so rendering never throws.
 */
export function getTemplate(id?: string | null): CredentialTemplate {
  return (
    (id ? byId.get(id) : undefined) ??
    byId.get(DEFAULT_TEMPLATE_ID) ??
    manifest[0]
  )
}
