'use client'
import React, { useState } from 'react'

interface CopyLinkButtonProps {
  /** Relative path to copy (resolved against the current origin). Defaults to the current page URL. */
  path?: string
  label?: string
  copiedLabel?: string
}

export function CopyLinkButton({
  path,
  label = 'Copy link',
  copiedLabel = '✓ Copied!',
}: CopyLinkButtonProps = {}) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    const url = path ? window.location.origin + path : window.location.href
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback: select a temporary input
      const input = document.createElement('input')
      input.value = url
      document.body.appendChild(input)
      input.select()
      document.execCommand('copy')
      document.body.removeChild(input)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <button
      onClick={handleCopy}
      className="btn bg-base-100  btn-outline btn-sm  md:btn-md gap-2 border-2"
    >
      {copied ? copiedLabel : label}
    </button>
  )
}
