'use client'
import React, { useState } from 'react'
import templateMeta from '@/templates/manifest.meta'
import type { OneTimeCredential } from '@/payload-types'

const TYPES: OneTimeCredential['achievementType'][] = ['Badge', 'Certificate', 'Diploma', 'Course', 'Workshop']

export interface OneTimeValues {
  recipientName: string
  recipientEmail: string
  name: string
  description: string
  narrative: string
  template: string
  achievementType: string
  /** yyyy-mm-dd, or empty if it never expires. */
  expirationDate: string
}

const EMPTY: OneTimeValues = {
  recipientName: '',
  recipientEmail: '',
  name: '',
  description: '',
  narrative: '',
  template: 'volunteer',
  achievementType: 'Certificate',
  expirationDate: '',
}

interface Props {
  /** Entry being edited; leave out to issue a new one. */
  entryId?: number
  initial?: OneTimeValues
  issuers: { id: number; name: string }[]
  defaultIssuerId?: number
  /** Revoked entries are shown but can no longer be changed. */
  readOnly?: boolean
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="text-xs text-base-content/60">{hint}</span>}
    </label>
  )
}

/** Payload nests per-field messages under errors[].data.errors. */
function errorMessage(data: unknown): string {
  const first = (data as { errors?: { message?: string; data?: { errors?: { message?: string; label?: string }[] } }[] })
    ?.errors?.[0]
  const fields = first?.data?.errors?.map((e) => [e.label, e.message].filter(Boolean).join(': ')).join(' ')
  return fields || first?.message || 'Something went wrong. Please try again.'
}

export function OneTimeForm({ entryId, initial = EMPTY, issuers, defaultIssuerId, readOnly = false }: Props) {
  const editing = entryId !== undefined
  const [values, setValues] = useState(initial)
  const [issuerId, setIssuerId] = useState(defaultIssuerId ? String(defaultIssuerId) : '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const bind = (key: keyof OneTimeValues) => ({
    value: values[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setValues((v) => ({ ...v, [key]: e.target.value })),
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSaving(true)
    const { narrative, recipientEmail, expirationDate, ...rest } = values
    const body = {
      ...rest,
      criteria: { narrative },
      ...(expirationDate !== initial.expirationDate ? { expirationDate: expirationDate || null } : {}),
      ...(editing ? {} : { recipientEmail, issuer: Number(issuerId) }),
    }
    try {
      const res = await fetch(`/api/one-time-credentials${editing ? `/${entryId}` : ''}`, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(errorMessage(data))
        setSaving(false)
        return
      }
      // Stays busy until the next page loads, so it cannot be issued twice.
      window.location.assign(`/dashboard/one-time/${data.doc.id}?done=${editing ? 'saved' : 'issued'}`)
    } catch {
      setError(
        editing
          ? 'Network error. Please try again.'
          : 'Network error. Check the credentials list before trying again: it may already have been issued.',
      )
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card card-bordered bg-base-100">
      <fieldset disabled={saving || readOnly} className="card-body gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Recipient name" hint="As it should appear on the certificate.">
            <input type="text" className="input input-bordered w-full" required {...bind('recipientName')} />
          </Field>
          <Field
            label="Recipient email"
            hint={editing ? 'Cannot be changed once issued.' : 'The certificate is sent here. Cannot be changed later.'}
          >
            <input type="email" className="input input-bordered w-full" required disabled={editing} {...bind('recipientEmail')} />
          </Field>
        </div>

        <Field
          label="Title"
          hint={
            values.template === 'volunteer'
              ? 'The project or activity. Printed after "volunteered with … for".'
              : 'What the certificate is for.'
          }
        >
          <input type="text" className="input input-bordered w-full" required {...bind('name')} />
        </Field>
        <Field label="Description" hint="What this person did.">
          <textarea className="textarea textarea-bordered w-full" rows={4} required {...bind('description')} />
        </Field>
        <Field label="Criteria" hint="How it was earned, such as the period, hours or type of work.">
          <textarea className="textarea textarea-bordered w-full" rows={3} required {...bind('narrative')} />
        </Field>

        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Template">
            <select className="select select-bordered w-full" {...bind('template')}>
              {templateMeta.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Type">
            <select className="select select-bordered w-full" {...bind('achievementType')}>
              {TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </Field>
          <Field label="Expires" hint="Optional.">
            <input type="date" className="input input-bordered w-full" {...bind('expirationDate')} />
          </Field>
        </div>

        {!editing && issuers.length > 1 && (
          <Field label="Issued by" hint="Cannot be changed later.">
            <select
              className="select select-bordered w-full"
              required
              value={issuerId}
              onChange={(e) => setIssuerId(e.target.value)}
            >
              <option value="" disabled>Choose an issuer</option>
              {issuers.map((i) => (
                <option key={i.id} value={i.id}>{i.name}</option>
              ))}
            </select>
          </Field>
        )}

        {error && <div role="alert" className="alert alert-error text-sm"><span>{error}</span></div>}

        {!readOnly && (
          <div className="flex items-center justify-end gap-2 pt-2">
            <a href="/dashboard/credentials" className="btn btn-ghost">Cancel</a>
            <button type="submit" className="btn btn-primary">
              {saving && <span className="loading loading-spinner loading-sm" />}
              {editing ? 'Save and re-sign' : 'Issue and send'}
            </button>
          </div>
        )}
      </fieldset>
    </form>
  )
}
