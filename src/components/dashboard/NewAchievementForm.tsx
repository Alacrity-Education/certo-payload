'use client'
import React, { useState } from 'react'
import { useRouter } from 'next/navigation'

const TYPES = ['Badge', 'Certificate', 'Diploma', 'Course', 'Workshop'] as const

interface Props {
  issuerProfileId: number
}

export function NewAchievementForm({ issuerProfileId }: Props) {
  const router = useRouter()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [narrative, setNarrative] = useState('')
  const [type, setType] = useState<string>('Badge')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!imageFile) {
      setError('Please select a badge image')
      return
    }
    setLoading(true)

    try {
      // 1. Upload image
      const formData = new FormData()
      formData.append('file', imageFile)
      formData.append('_payload', JSON.stringify({ alt: name }))

      const mediaRes = await fetch('/api/media', { method: 'POST', body: formData })
      const mediaData = await mediaRes.json()
      if (!mediaRes.ok) {
        setError(mediaData.errors?.[0]?.message ?? mediaData.message ?? 'Image upload failed')
        return
      }
      const mediaId: number = mediaData.doc?.id

      // 2. Create achievement (issuer auto-resolved server-side from the user's profile)
      const achRes = await fetch('/api/achievements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description,
          image: mediaId,
          achievementType: type,
          criteria: { narrative },
          issuer: issuerProfileId,
        }),
      })
      const achData = await achRes.json()
      if (!achRes.ok) {
        setError(achData.errors?.[0]?.message ?? achData.message ?? 'Failed to create achievement')
        return
      }

      router.push('/dashboard/achievements')
      router.refresh()
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card card-bordered bg-base-100">
      <div className="card-body gap-5">
        <label className="form-control flex flex-row">
          <div className="label">
            <span className="label-text font-medium">Name</span>
          </div>
          <div className="flex-1"></div>
          <input
            type="text"
            className="input input-bordered"
            placeholder="e.g. JavaScript Fundamentals"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>

        <label className="form-control flex flex-row">
          <div className="label">
            <span className="label-text font-medium">Type</span>
          </div>
          <div className="flex-1"></div>
          <select
            className="select select-bordered"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            {TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>

        <label className="form-control flex flex-row">
          <div className="label">
            <span className="label-text font-medium">Description</span>
          </div>
          <div className="flex-1"></div>
          <textarea
            className="textarea textarea-bordered"
            rows={3}
            placeholder="What this achievement represents"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
        </label>

        <label className="form-control flex flex-row">
          <div className="label">
            <span className="label-text font-medium">Criteria / narrative</span>
          </div>
          <div className="flex-1"></div>
          <textarea
            className="textarea textarea-bordered"
            rows={3}
            placeholder="How recipients earn this achievement"
            value={narrative}
            onChange={(e) => setNarrative(e.target.value)}
            required
          />
        </label>

        <label className="form-control flex flex-row">
          <div className="label">
            <span className="label-text font-medium">Badge image</span>
          </div>
          <div className="flex-1"></div>
          <div className="flex flex-col">
            <input
              type="file"
              className="file-input file-input-bordered w-full"
              accept="image/png,image/jpeg,image/svg+xml,image/webp"
              onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
              required
            />
            <div className="label">
              <span className="label-text-alt text-base-content/50">PNG, JPEG, SVG or WebP</span>
            </div>
          </div>
        </label>

        {error && (
          <div className="alert alert-error text-sm">
            <span>{error}</span>
          </div>
        )}

        <div className="card-actions justify-end pt-2">
          <a href="/dashboard/achievements" className="btn btn-ghost">
            Cancel
          </a>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? (
              <span className="loading loading-spinner loading-sm" />
            ) : (
              'Create achievement'
            )}
          </button>
        </div>
      </div>
    </form>
  )
}
