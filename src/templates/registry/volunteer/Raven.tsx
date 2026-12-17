import type { CSSProperties } from 'react'
import { RAVEN_DETAIL, RAVEN_LINES, RAVEN_SOLID } from './raven'

/**
 * The Alacrity raven as a line drawing, as on the alacrity.education hero.
 * Strokes use currentColor. Each segment carries its depth as --d so the page
 * can draw the raven in, beak first, the way the site does.
 */
export function RavenLines({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 366 370" fill="none" aria-hidden="true" focusable="false">
      {RAVEN_LINES.map(([depth, d], i) => (
        <path
          key={i}
          d={d}
          pathLength={1}
          stroke="currentColor"
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ '--d': depth } as CSSProperties}
        />
      ))}
      <path className="vol-raven__detail" d={RAVEN_DETAIL} fill="currentColor" />
    </svg>
  )
}

/** The solid raven logo mark, in currentColor. */
export function RavenMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 1464 1336" aria-hidden="true" focusable="false">
      <path transform="translate(0 1336) scale(1 -1)" d={RAVEN_SOLID} fill="currentColor" />
    </svg>
  )
}
