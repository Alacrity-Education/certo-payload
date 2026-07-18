'use client'
import React, { useState } from 'react'
import { listTemplates } from '@/templates/registry'
import { buildSampleView } from '@/templates/sample-view'
import type { CredentialView } from '@/templates/types'

interface Props {
  achievementId: number
  initialTemplateId: string
  /** Seeds the previews with this achievement's real details. */
  sample: {
    achievementName: string
    description: string | null
    criteriaNarrative: string | null
    achievementType: string | null
    badgeImageUrl: string | null
    issuerName: string
    issuerImageUrl: string | null
  }
  /** A real credential page URL to open for a full print preview, if any exists. */
  sampleCredentialUrl: string | null
}

/** Scales a full-size layout down into a fixed preview box. */
function PreviewFrame({
  children,
  scale,
  height,
}: {
  children: React.ReactNode
  scale: number
  height: number
}) {
  return (
    <div
      className="relative w-full overflow-hidden rounded-lg border border-base-300 bg-base-200 pointer-events-none"
      style={{ height }}
    >
      <div
        style={{
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          width: `${100 / scale}%`,
        }}
      >
        {children}
      </div>
    </div>
  )
}

export function TemplateSelector({ achievementId, initialTemplateId, sample, sampleCredentialUrl }: Props) {
  const templates = listTemplates()
  const [selected, setSelected] = useState(initialTemplateId)
  const [saving, setSaving] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [savedId, setSavedId] = useState<string | null>(null)

  const view: CredentialView = buildSampleView(sample)

  async function choose(id: string) {
    if (saving) return
    setSaving(id)
    setError(null)
    const prev = selected
    setSelected(id)
    try {
      const res = await fetch(`/api/achievements/${achievementId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ template: id }),
      })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        setError(d?.errors?.[0]?.message ?? 'Failed to save template')
        setSelected(prev)
        return
      }
      setSavedId(id)
    } catch {
      setError('Network error while saving')
      setSelected(prev)
    } finally {
      setSaving(null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Choose a template</h2>
        <p className="text-sm text-base-content/50">
          Templates are defined in code under <code className="text-xs">src/templates/registry</code>. The selected one
          renders both the credential page and the printed certificate. Previews below use this achievement&apos;s details.
        </p>
      </div>

      {error && (
        <div className="alert alert-error text-sm">
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {templates.map((t) => {
          const isSelected = selected === t.id
          const isSaving = saving === t.id
          return (
            <div
              key={t.id}
              className={`card card-bordered bg-base-100 transition-shadow ${
                isSelected ? 'border-primary ring-2 ring-primary/30' : 'hover:shadow-md'
              }`}
            >
              <div className="card-body gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="card-title text-base flex items-center gap-2">
                      {t.name}
                      {isSelected && <span className="badge badge-primary badge-sm">Selected</span>}
                      {savedId === t.id && isSelected && <span className="text-xs text-success">✓ Saved</span>}
                    </h3>
                    {t.description && <p className="text-sm text-base-content/50">{t.description}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => choose(t.id)}
                    disabled={isSelected || !!saving}
                    className={`btn btn-sm ${isSelected ? 'btn-disabled' : 'btn-primary'}`}
                  >
                    {isSaving ? <span className="loading loading-spinner loading-xs" /> : isSelected ? 'Active' : 'Use this'}
                  </button>
                </div>

                {/* Live page preview */}
                <div>
                  <p className="text-xs uppercase tracking-widest text-base-content/40 mb-1.5">Page preview</p>
                  <PreviewFrame scale={0.42} height={260}>
                    <t.Page view={view} />
                  </PreviewFrame>
                </div>

                {/* Live print preview */}
                <div>
                  <p className="text-xs uppercase tracking-widest text-base-content/40 mb-1.5">Print preview</p>
                  <PreviewFrame scale={0.32} height={190}>
                    <div style={{ width: 900 }}>
                      <t.Print view={view} />
                    </div>
                  </PreviewFrame>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {sampleCredentialUrl && (
        <p className="text-sm text-base-content/50">
          Want the real thing?{' '}
          <a href={sampleCredentialUrl} target="_blank" rel="noopener noreferrer" className="link link-primary">
            Open a live credential page
          </a>{' '}
          issued from this achievement and use your browser&apos;s Print (⌘/Ctrl+P) to preview the certificate.
        </p>
      )}
    </div>
  )
}

export default TemplateSelector
