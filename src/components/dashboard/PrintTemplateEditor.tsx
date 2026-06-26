'use client'
import React, { useRef, useState } from 'react'

interface PrintTemplate {
  bgImageId: number | null
  bgColor: string
  bgOpacity: number
  accentColor: string
  font: string
  borderStyle: string
  showQr: boolean
  screenBgImageId: number | null
  screenBgOpacity: number
}

interface Props {
  achievementId: number
  achievementName: string
  description: string | null
  criteriaNarrative: string | null
  issuerName: string
  badgeImageUrl: string | null
  initial: Partial<PrintTemplate> & { bgImageUrl?: string | null; screenBgImageUrl?: string | null }
}

const FONTS = [
  { label: 'Georgia (Serif)', value: 'Georgia, serif' },
  { label: "Palatino (Elegant)", value: "'Palatino Linotype', Palatino, serif" },
  { label: 'Garamond (Classic)', value: 'Garamond, serif' },
  { label: "Times New Roman (Traditional)", value: "'Times New Roman', Times, serif" },
  { label: 'Arial (Modern)', value: 'Arial, Helvetica, sans-serif' },
  { label: "Helvetica (Clean)", value: "'Helvetica Neue', Helvetica, Arial, sans-serif" },
]

const BORDER_STYLES = [
  { label: 'Solid', value: 'solid' },
  { label: 'Double', value: 'double' },
  { label: 'Dashed', value: 'dashed' },
  { label: 'None', value: 'none' },
]

export function PrintTemplateEditor({ achievementId, achievementName, description, criteriaNarrative, issuerName, badgeImageUrl, initial }: Props) {
  const [tmpl, setTmpl] = useState<PrintTemplate>({
    bgImageId: initial.bgImageId ?? null,
    bgColor: initial.bgColor ?? '#ffffff',
    bgOpacity: initial.bgOpacity ?? 100,
    accentColor: initial.accentColor ?? '#6550a3',
    font: initial.font ?? 'Georgia, serif',
    borderStyle: initial.borderStyle ?? 'solid',
    showQr: initial.showQr ?? true,
    screenBgImageId: initial.screenBgImageId ?? null,
    screenBgOpacity: initial.screenBgOpacity ?? 20,
  })
  const [bgImageUrl, setBgImageUrl] = useState<string | null>(initial.bgImageUrl ?? null)
  const [screenBgImageUrl, setScreenBgImageUrl] = useState<string | null>(initial.screenBgImageUrl ?? null)
  const [uploading, setUploading] = useState(false)
  const [screenUploading, setScreenUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [screenUploadError, setScreenUploadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const screenFileRef = useRef<HTMLInputElement>(null)

  function update<K extends keyof PrintTemplate>(key: K, value: PrintTemplate[K]) {
    setTmpl(prev => ({ ...prev, [key]: value }))
    setSaved(false)
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setUploadError(null)
    try {
      const form = new FormData()
      form.append('file', file)
      form.append('_payload', JSON.stringify({ alt: `Background for ${achievementName}` }))
      const res = await fetch('/api/media', { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) {
        setUploadError(data?.errors?.[0]?.message ?? 'Upload failed')
        return
      }
      setBgImageUrl(data.doc?.url ?? null)
      update('bgImageId', data.doc?.id ?? null)
    } catch {
      setUploadError('Network error during upload')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  function removeImage() {
    setBgImageUrl(null)
    setTmpl(prev => ({ ...prev, bgImageId: null }))
    setSaved(false)
  }

  async function handleScreenImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setScreenUploading(true)
    setScreenUploadError(null)
    try {
      const form = new FormData()
      form.append('file', file)
      form.append('_payload', JSON.stringify({ alt: `Page background for ${achievementName}` }))
      const res = await fetch('/api/media', { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) {
        setScreenUploadError(data?.errors?.[0]?.message ?? 'Upload failed')
        return
      }
      setScreenBgImageUrl(data.doc?.url ?? null)
      update('screenBgImageId', data.doc?.id ?? null)
    } catch {
      setScreenUploadError('Network error during upload')
    } finally {
      setScreenUploading(false)
      if (screenFileRef.current) screenFileRef.current.value = ''
    }
  }

  function removeScreenImage() {
    setScreenBgImageUrl(null)
    setTmpl(prev => ({ ...prev, screenBgImageId: null }))
    setSaved(false)
  }

  async function handleSave() {
    setSaving(true)
    setSaveError(null)
    try {
      const res = await fetch(`/api/achievements/${achievementId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          printTemplate: {
            bgImage: tmpl.bgImageId,
            bgColor: tmpl.bgColor,
            bgOpacity: tmpl.bgOpacity,
            accentColor: tmpl.accentColor,
            font: tmpl.font,
            borderStyle: tmpl.borderStyle,
            showQr: tmpl.showQr,
            screenBgImage: tmpl.screenBgImageId,
            screenBgOpacity: tmpl.screenBgOpacity,
          },
        }),
      })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        setSaveError(d?.errors?.[0]?.message ?? 'Save failed')
        return
      }
      setSaved(true)
    } catch {
      setSaveError('Network error')
    } finally {
      setSaving(false)
    }
  }

  const border = tmpl.borderStyle === 'none' ? 'none' : `3px ${tmpl.borderStyle} ${tmpl.accentColor}`
  const opacity = tmpl.bgOpacity / 100

  return (
    <div className="space-y-10">

      {/* ── Section 1: Print certificate ─────────────────────── */}
      <div>
        <div className="mb-4">
          <h2 className="text-lg font-semibold">Print certificate</h2>
          <p className="text-sm text-base-content/50">Customise the PDF/print layout issued with each credential.</p>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Print controls */}
          <div className="card card-bordered bg-base-100">
            <div className="card-body gap-5">

              {/* Background image */}
              <div className="form-control">
                <label className="label"><span className="label-text font-medium">Background image</span></label>
                {bgImageUrl ? (
                  <div className="flex items-center gap-3">
                    <div className="w-16 h-10 rounded border border-base-300 overflow-hidden flex-shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={bgImageUrl} alt="Background" className="w-full h-full object-cover" />
                    </div>
                    <span className="text-sm text-base-content/60 flex-1 truncate">Background set</span>
                    <button type="button" onClick={removeImage} className="btn btn-ghost btn-xs text-error">Remove</button>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="btn btn-outline btn-sm gap-2">
                      {uploading ? <span className="loading loading-spinner loading-xs" /> : '↑'}
                      {uploading ? 'Uploading…' : 'Upload image'}
                    </button>
                    <span className="text-xs text-base-content/40">PNG, JPG, SVG · overrides color</span>
                  </div>
                )}
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                {uploadError && <p className="text-error text-xs mt-1">{uploadError}</p>}
              </div>

              {bgImageUrl && (
                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-medium">Background opacity</span>
                    <span className="label-text-alt font-mono">{tmpl.bgOpacity}%</span>
                  </label>
                  <input type="range" min={0} max={100} step={5} value={tmpl.bgOpacity} onChange={e => update('bgOpacity', Number(e.target.value))} className="range range-primary range-sm" />
                  <div className="flex justify-between text-xs text-base-content/40 px-1 mt-1"><span>0%</span><span>50%</span><span>100%</span></div>
                </div>
              )}

              {/* Background color */}
              <div className="form-control">
                <label className="label">
                  <span className="label-text font-medium">Background color</span>
                  {bgImageUrl && <span className="label-text-alt text-base-content/40">overridden by image</span>}
                </label>
                <div className={`flex items-center gap-3 ${bgImageUrl ? 'opacity-40' : ''}`}>
                  <input type="color" value={tmpl.bgColor} onChange={e => update('bgColor', e.target.value)} disabled={!!bgImageUrl} className="w-10 h-10 rounded border border-base-300 cursor-pointer bg-transparent p-0.5 flex-shrink-0" />
                  <input type="text" value={tmpl.bgColor} onChange={e => update('bgColor', e.target.value)} disabled={!!bgImageUrl} className="input input-bordered input-sm flex-1 font-mono" placeholder="#ffffff" />
                </div>
              </div>

              {/* Accent color */}
              <div className="form-control">
                <label className="label"><span className="label-text font-medium">Accent / border color</span></label>
                <div className="flex items-center gap-3">
                  <input type="color" value={tmpl.accentColor} onChange={e => update('accentColor', e.target.value)} className="w-10 h-10 rounded border border-base-300 cursor-pointer bg-transparent p-0.5 flex-shrink-0" />
                  <input type="text" value={tmpl.accentColor} onChange={e => update('accentColor', e.target.value)} className="input input-bordered input-sm flex-1 font-mono" placeholder="#6550a3" />
                </div>
              </div>

              {/* Font */}
              <div className="form-control">
                <label className="label"><span className="label-text font-medium">Certificate font</span></label>
                <select value={tmpl.font} onChange={e => update('font', e.target.value)} className="select select-bordered" style={{ fontFamily: tmpl.font }}>
                  {FONTS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
                </select>
              </div>

              {/* Border style */}
              <div className="form-control">
                <label className="label"><span className="label-text font-medium">Border</span></label>
                <div className="flex gap-2 flex-wrap">
                  {BORDER_STYLES.map(b => (
                    <label key={b.value} className="cursor-pointer flex items-center gap-2 px-3 py-2 rounded-btn border border-base-300 hover:border-primary transition-colors has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                      <input type="radio" name="borderStyle" value={b.value} checked={tmpl.borderStyle === b.value} onChange={() => update('borderStyle', b.value)} className="radio radio-primary radio-sm" />
                      <span className="text-sm">{b.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* QR toggle */}
              <div className="form-control">
                <label className="label cursor-pointer">
                  <span className="label-text font-medium">Show QR code on certificate</span>
                  <input type="checkbox" checked={tmpl.showQr} onChange={e => update('showQr', e.target.checked)} className="toggle toggle-primary toggle-sm" />
                </label>
                <p className="text-xs text-base-content/40 -mt-1">QR links to the verify URL for quick scanning</p>
              </div>

            </div>
          </div>

          {/* Print preview */}
          <div className="card card-bordered bg-base-100 sticky top-6">
            <div className="card-body gap-4">
              <h3 className="card-title text-base">Preview</h3>
              <div style={{ background: bgImageUrl ? undefined : tmpl.bgColor, border, borderRadius: 4, padding: '28px 36px', fontFamily: tmpl.font, color: '#1a1a2e', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 240, position: 'relative', overflow: 'hidden' }}>
                {bgImageUrl && (
                  <div style={{ position: 'absolute', inset: 0, backgroundImage: `url(${bgImageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center', opacity, zIndex: 0 }} />
                )}
                <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, width: '100%' }}>
                  <div style={{ alignSelf: 'flex-end', fontSize: 7, color: tmpl.accentColor, fontFamily: 'sans-serif', letterSpacing: 1, textTransform: 'uppercase', textAlign: 'right' }}>Alacrity OpenBadges · OBv3.0</div>
                  <div style={{ fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: '#666', fontFamily: 'sans-serif' }}>Certificate of Achievement</div>
                  <div style={{ fontSize: 9, color: '#888', fontStyle: 'italic' }}>This is to certify that</div>
                  <div style={{ fontSize: 20, fontWeight: 'bold', color: tmpl.accentColor }}>Recipient Name</div>
                  <div style={{ fontSize: 9, color: '#888', fontStyle: 'italic' }}>has earned the credential</div>
                  <div style={{ fontSize: 15, fontWeight: 'bold' }}>{achievementName}</div>
                  {badgeImageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={badgeImageUrl} alt="" style={{ width: 32, height: 32, objectFit: 'contain' }} />
                  )}
                  {description && (
                    <div style={{ fontSize: 8, lineHeight: 1.5, color: '#444', maxWidth: '80%', whiteSpace: 'pre-line' }}>{description}</div>
                  )}
                  {criteriaNarrative && (
                    <div style={{ fontSize: 7, lineHeight: 1.5, color: '#666', maxWidth: '80%', fontFamily: 'sans-serif', whiteSpace: 'pre-line' }}>
                      <strong style={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>Criteria: </strong>{criteriaNarrative}
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: 20, fontSize: 8, color: '#555', marginTop: 4, fontFamily: 'sans-serif' }}>
                    <div><strong>Issued by</strong><br />{issuerName}</div>
                    <div><strong>Date</strong><br />Jan 1, 2026</div>
                  </div>
                  {tmpl.showQr && (
                    <div style={{ width: 28, height: 28, background: '#e5e7eb', borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 4 }}>
                      <span style={{ fontSize: 6, color: '#6b7280' }}>QR</span>
                    </div>
                  )}
                </div>
              </div>
              <p className="text-xs text-base-content/40 text-center">Scaled preview of the printed certificate.</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Section 2: Credential page background ─────────────── */}
      <div>
        <div className="mb-4">
          <h2 className="text-lg font-semibold">Credential page</h2>
          <p className="text-sm text-base-content/50">Background image shown when a recipient opens their credential link in a browser.</p>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Page bg controls */}
          <div className="card card-bordered bg-base-100">
            <div className="card-body gap-5">

              <div className="form-control">
                <label className="label"><span className="label-text font-medium">Background image</span></label>
                {screenBgImageUrl ? (
                  <div className="flex items-center gap-3">
                    <div className="w-16 h-10 rounded border border-base-300 overflow-hidden flex-shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={screenBgImageUrl} alt="Page background" className="w-full h-full object-cover" />
                    </div>
                    <span className="text-sm text-base-content/60 flex-1 truncate">Background set</span>
                    <button type="button" onClick={removeScreenImage} className="btn btn-ghost btn-xs text-error">Remove</button>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => screenFileRef.current?.click()} disabled={screenUploading} className="btn btn-outline btn-sm gap-2">
                      {screenUploading ? <span className="loading loading-spinner loading-xs" /> : '↑'}
                      {screenUploading ? 'Uploading…' : 'Upload image'}
                    </button>
                    <span className="text-xs text-base-content/40">PNG, JPG, SVG</span>
                  </div>
                )}
                <input ref={screenFileRef} type="file" accept="image/*" className="hidden" onChange={handleScreenImageUpload} />
                {screenUploadError && <p className="text-error text-xs mt-1">{screenUploadError}</p>}
              </div>

              {screenBgImageUrl && (
                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-medium">Opacity</span>
                    <span className="label-text-alt font-mono">{tmpl.screenBgOpacity}%</span>
                  </label>
                  <input type="range" min={0} max={100} step={5} value={tmpl.screenBgOpacity} onChange={e => update('screenBgOpacity', Number(e.target.value))} className="range range-primary range-sm" />
                  <div className="flex justify-between text-xs text-base-content/40 px-1 mt-1"><span>0%</span><span>50%</span><span>100%</span></div>
                </div>
              )}

            </div>
          </div>

          {/* Page bg preview */}
          <div className="card card-bordered bg-base-100 sticky top-6">
            <div className="card-body gap-4">
              <h3 className="card-title text-base">Preview</h3>
              <div style={{ position: 'relative', borderRadius: 8, overflow: 'hidden', minHeight: 200, background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {screenBgImageUrl && (
                  <div style={{ position: 'absolute', inset: 0, backgroundImage: `url(${screenBgImageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center', opacity: tmpl.screenBgOpacity / 100 }} />
                )}
                <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '28px 36px' }}>
                  <div style={{ width: 56, height: 56, borderRadius: 12, background: 'rgba(101,80,163,0.15)', border: '2px solid rgba(101,80,163,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24 }}>🏅</div>
                  <div style={{ fontWeight: 700, fontSize: 16, color: '#1a1a2e' }}>{achievementName}</div>
                  <div style={{ borderRadius: 6, border: '1px solid rgba(0,0,0,0.1)', padding: '6px 16px', fontSize: 12, color: '#444' }}>Awarded to Recipient</div>
                  <div style={{ borderRadius: 6, border: '1px solid rgba(0,0,0,0.1)', padding: '6px 16px', fontSize: 12, color: '#444' }}>Issued by {issuerName}</div>
                </div>
              </div>
              {!screenBgImageUrl && (
                <p className="text-xs text-base-content/40 text-center">Upload a background image to preview it here.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Save ─────────────────────────────────────────────── */}
      {saveError && <div className="alert alert-error text-sm"><span>{saveError}</span></div>}
      <div className="flex justify-end">
        <button onClick={handleSave} disabled={saving} className="btn btn-primary">
          {saving
            ? <><span className="loading loading-spinner loading-sm" /> Saving…</>
            : saved ? '✓ Saved' : 'Save template'}
        </button>
      </div>

    </div>
  )
}
