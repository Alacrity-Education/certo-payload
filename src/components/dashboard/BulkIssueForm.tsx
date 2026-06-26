'use client'
import React, { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'

interface AchievementOption { id: number; name: string; type: string }

interface Recipient { name: string; email: string; expirationDate: string; error?: string }

interface BulkResult { email: string; status: 'success' | 'error'; uid?: string; error?: string }

interface Props { achievements: AchievementOption[] }

function downloadTemplate() {
  const csv = 'name,email,expiration_date\nJane Doe,jane@example.com,2027-12-31\nJohn Smith,john@example.com,'
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = 'certo-recipients-template.csv'; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function parseCSV(text: string): Recipient[] {
  const lines = text.trim().split(/\r?\n/)
  if (lines.length < 2) return []
  const header = lines[0].toLowerCase().split(',').map(h => h.trim())
  const nameIdx = header.indexOf('name')
  const emailIdx = header.indexOf('email')
  const expIdx = header.findIndex(h => h.includes('expir'))

  return lines.slice(1).map(line => {
    const cols = line.split(',').map(c => c.trim().replace(/^["']|["']$/g, ''))
    const name = nameIdx >= 0 ? (cols[nameIdx] ?? '') : cols[0] ?? ''
    const email = emailIdx >= 0 ? (cols[emailIdx] ?? '') : cols[1] ?? ''
    const expirationDate = expIdx >= 0 ? (cols[expIdx] ?? '') : cols[2] ?? ''
    const error = !name ? 'Name required' : !email || !email.includes('@') ? 'Valid email required' : undefined
    return { name, email, expirationDate, error }
  }).filter(r => r.name || r.email)
}

export function BulkIssueForm({ achievements }: Props) {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [achievementId, setAchievementId] = useState<number>(achievements[0]?.id ?? 0)
  const [recipients, setRecipients] = useState<Recipient[]>([])
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<{ total: number; succeeded: number; failed: number; results: BulkResult[] } | null>(null)
  const [parseError, setParseError] = useState<string | null>(null)

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setParseError(null)
    const reader = new FileReader()
    reader.onload = ev => {
      const text = ev.target?.result as string
      const parsed = parseCSV(text)
      if (parsed.length === 0) { setParseError('No valid rows found. Check the CSV format.'); return }
      setRecipients(parsed)
      setResults(null)
    }
    reader.readAsText(file)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const valid = recipients.filter(r => !r.error)
    if (valid.length === 0) return
    setLoading(true)
    try {
      const res = await fetch('/api/issue/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ achievementId, recipients: valid.map(r => ({ name: r.name, email: r.email, expirationDate: r.expirationDate || undefined })) }),
      })
      const data = await res.json()
      if (!res.ok) { setParseError(data.error ?? 'Request failed'); return }
      setResults(data)
      if (data.failed === 0) setTimeout(() => router.push('/dashboard/credentials'), 1500)
    } catch { setParseError('Network error') }
    finally { setLoading(false) }
  }

  const validCount = recipients.filter(r => !r.error).length
  const invalidCount = recipients.filter(r => r.error).length

  return (
    <div className="space-y-6">
      {/* Achievement selector */}
      <div className="card card-bordered bg-base-100">
        <div className="card-body gap-4">
          <h2 className="card-title text-base">1. Select achievement</h2>
          <select className="select select-bordered" value={achievementId} onChange={e => setAchievementId(Number(e.target.value))}>
            {achievements.map(a => <option key={a.id} value={a.id}>{a.name} ({a.type})</option>)}
          </select>
        </div>
      </div>

      {/* CSV upload */}
      <div className="card card-bordered bg-base-100">
        <div className="card-body gap-4">
          <div className="flex items-center justify-between">
            <h2 className="card-title text-base">2. Upload recipients CSV</h2>
            <button type="button" onClick={downloadTemplate} className="btn btn-ghost btn-xs gap-1">
              ↓ Download template
            </button>
          </div>
          <div className="text-sm text-base-content/60 font-mono bg-base-200 rounded-btn p-3">
            name,email,expiration_date<br />
            Jane Doe,jane@example.com,2027-12-31<br />
            John Smith,john@example.com,
          </div>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="file-input file-input-bordered w-full"
            onChange={handleFile}
          />
          {parseError && <div className="alert alert-error text-sm"><span>{parseError}</span></div>}
        </div>
      </div>

      {/* Preview */}
      {recipients.length > 0 && !results && (
        <div className="card card-bordered bg-base-100">
          <div className="card-body gap-4">
            <div className="flex items-center gap-3">
              <h2 className="card-title text-base flex-1">3. Preview</h2>
              {validCount > 0 && <span className="badge badge-success">{validCount} valid</span>}
              {invalidCount > 0 && <span className="badge badge-error">{invalidCount} invalid</span>}
            </div>
            <div className="overflow-x-auto rounded-box border border-base-300 max-h-64">
              <table className="table table-xs w-full">
                <thead><tr><th>Name</th><th>Email</th><th>Expires</th><th>Status</th></tr></thead>
                <tbody>
                  {recipients.map((r, i) => (
                    <tr key={i} className={r.error ? 'bg-error/5' : ''}>
                      <td>{r.name || <span className="text-error">—</span>}</td>
                      <td>{r.email || <span className="text-error">—</span>}</td>
                      <td className="text-base-content/60">{r.expirationDate || '—'}</td>
                      <td>{r.error
                        ? <span className="badge badge-error badge-xs">{r.error}</span>
                        : <span className="badge badge-success badge-xs">OK</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <form onSubmit={handleSubmit}>
              <button type="submit" className="btn btn-primary w-full" disabled={loading || validCount === 0}>
                {loading
                  ? <><span className="loading loading-spinner loading-sm" /> Issuing {validCount} credentials…</>
                  : `Issue ${validCount} credential${validCount !== 1 ? 's' : ''}`}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Results */}
      {results && (
        <div className="card card-bordered bg-base-100">
          <div className="card-body gap-4">
            <h2 className="card-title text-base">Results</h2>
            <div className="flex gap-4">
              <div className="stat bg-success/10 rounded-box p-4">
                <div className="stat-title">Succeeded</div>
                <div className="stat-value text-success text-2xl">{results.succeeded}</div>
              </div>
              {results.failed > 0 && (
                <div className="stat bg-error/10 rounded-box p-4">
                  <div className="stat-title">Failed</div>
                  <div className="stat-value text-error text-2xl">{results.failed}</div>
                </div>
              )}
            </div>
            {results.failed > 0 && (
              <div className="overflow-x-auto rounded-box border border-base-300">
                <table className="table table-xs w-full">
                  <thead><tr><th>Email</th><th>Status</th><th>Error</th></tr></thead>
                  <tbody>
                    {results.results.map((r, i) => (
                      <tr key={i}>
                        <td>{r.email}</td>
                        <td><span className={`badge badge-xs ${r.status === 'success' ? 'badge-success' : 'badge-error'}`}>{r.status}</span></td>
                        <td className="text-base-content/60">{r.error ?? (r.uid ? `uid: ${r.uid}` : '—')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {results.failed === 0 && (
              <div className="alert alert-success"><span>All credentials issued. Redirecting…</span></div>
            )}
            <a href="/dashboard/credentials" className="btn btn-outline btn-sm">View all credentials →</a>
          </div>
        </div>
      )}
    </div>
  )
}
