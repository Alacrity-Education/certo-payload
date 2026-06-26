'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Button,
  Modal,
  toast,
  useConfig,
  useDocumentInfo,
  useFormFields,
  useModal,
} from '@payloadcms/ui'

const modalSlug = 'confirm-delete-achievement'
const baseClass = 'confirm-delete-achievement'

/**
 * Replaces the default Achievement delete control with a guarded flow:
 * the user must type the exact achievement name before deletion is allowed.
 * Deleting the achievement cascades to every credential issued from it
 * (handled server-side in the Achievements `beforeDelete` hook).
 */
export const ConfirmDeleteAchievement: React.FC = () => {
  const { id, collectionSlug } = useDocumentInfo()
  const name = useFormFields(([fields]) => (fields?.name?.value as string) || '')
  const {
    config: {
      routes: { api, admin },
    },
  } = useConfig()
  const { openModal, closeModal } = useModal()
  const router = useRouter()

  const [typed, setTyped] = useState('')
  const [deleting, setDeleting] = useState(false)

  // Only show on existing documents (not on the "create new" view).
  if (!id) return null

  const confirmed = name.trim().length > 0 && typed.trim() === name.trim()

  const handleDelete = async () => {
    if (!confirmed || deleting) return
    setDeleting(true)
    try {
      const res = await fetch(`${api}/${collectionSlug}/${id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      })
      if (res.ok) {
        toast.success('Achievement and all credentials issued from it were deleted.')
        closeModal(modalSlug)
        router.push(`${admin}/collections/${collectionSlug}`)
        return
      }
      const json = await res.json().catch(() => ({}))
      toast.error(json?.errors?.[0]?.message || 'Failed to delete the achievement.')
      setDeleting(false)
    } catch {
      toast.error('Failed to delete the achievement.')
      setDeleting(false)
    }
  }

  const openConfirm = () => {
    setTyped('')
    openModal(modalSlug)
  }

  return (
    <React.Fragment>
      {/* Hide the built-in delete control while this collection's edit view is mounted,
          so deletion can only go through the guarded flow below. */}
      <style>{`
        #action-delete { display: none !important; }
        .${baseClass}__trigger {
          background-color: var(--theme-error-500);
          border-color: var(--theme-error-500);
          color: #fff;
        }
        .${baseClass}__wrapper { padding: var(--base); }
        .${baseClass}__content { margin-bottom: calc(var(--base) * 1.5); }
        .${baseClass}__input {
          width: 100%;
          padding: 8px 12px;
          margin-top: 8px;
          border: 1px solid var(--theme-elevation-150);
          border-radius: 4px;
          background: var(--theme-input-bg);
          color: var(--theme-elevation-800);
        }
        .${baseClass}__controls {
          display: flex;
          justify-content: flex-end;
          gap: var(--base);
        }
      `}</style>

      <Button
        buttonStyle="secondary"
        className={`${baseClass}__trigger`}
        onClick={openConfirm}
        size="small"
        type="button"
      >
        Delete
      </Button>

      <Modal slug={modalSlug} className={baseClass} closeOnBlur={false}>
        <div className={`${baseClass}__wrapper`}>
          <div className={`${baseClass}__content`}>
            <h1>Delete this achievement?</h1>
            <p>
              This permanently deletes the achievement <strong>and every credential ever
              issued from it</strong>. Recipients will no longer be able to view or verify
              those credentials. This cannot be undone.
            </p>
            <p>
              To confirm, type the achievement name <strong>{name}</strong> below:
            </p>
            <input
              autoComplete="off"
              className={`${baseClass}__input`}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={name}
              type="text"
              value={typed}
            />
          </div>
          <div className={`${baseClass}__controls`}>
            <Button
              buttonStyle="secondary"
              disabled={deleting}
              onClick={() => closeModal(modalSlug)}
              size="large"
              type="button"
            >
              Cancel
            </Button>
            <Button
              className={`${baseClass}__trigger`}
              disabled={!confirmed || deleting}
              onClick={handleDelete}
              size="large"
              type="button"
            >
              {deleting ? 'Deleting…' : 'Delete achievement'}
            </Button>
          </div>
        </div>
      </Modal>
    </React.Fragment>
  )
}
