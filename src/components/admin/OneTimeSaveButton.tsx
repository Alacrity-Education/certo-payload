'use client'
import { SaveButton, useDocumentInfo } from '@payloadcms/ui'

/** Says what saving does: a new entry is issued and emailed straight away. */
export function OneTimeSaveButton() {
  const { id } = useDocumentInfo()
  return <SaveButton label={id ? 'Save and re-sign' : 'Issue and send'} />
}
