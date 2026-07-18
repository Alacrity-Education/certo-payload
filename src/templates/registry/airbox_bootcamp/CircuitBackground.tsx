'use client'
import React, { useEffect, useRef } from 'react'
import gsap from 'gsap'

interface Region {
  /** All values are fractions of the viewBox (0..1). */
  x0: number
  y0: number
  x1: number
  y1: number
}

interface Props {
  /** URL of the SVG to inline (fetched at runtime, then injected into the DOM). */
  src: string
  className?: string
  /** Colour of the travelling light pulse. Accepts any CSS colour, incl. `var(--color-accent)`. */
  glowColor?: string
  /** How many light pulses run at once (distributed across the longest traces). */
  pulses?: number
  /**
   * Regions of the artwork to leave un-animated, as fractions of the viewBox.
   * Defaults to the bottom-left corner (the bird logo).
   */
  excludeRegions?: Region[]
  /** Skip circular terminals/vias (small, near-square traces). Default true. */
  skipDots?: boolean
  /** Called once the SVG has been fetched and injected (success or failure). */
  onReady?: () => void
}

const DEFAULT_EXCLUDE: Region[] = [{ x0: 0, y0: 0.62, x1: 0.24, y1: 1 }]
const NON_RENDERED = new Set(['defs', 'mask', 'clippath', 'pattern', 'symbol'])

/**
 * Inlines an SVG into the DOM (instead of rendering it through <img>/next Image)
 * so its individual paths are reachable, then animates a glowing "light" that
 * travels along each circuit trace using GSAP.
 *
 * The circuit traces are the *stroked* paths (fill="none"). For each chosen trace
 * we build a bright glowing clone, position it via the trace's CTM, and place it
 * in a dedicated overlay layer at the SVG root. Rendering at the root (rather than
 * inside the trace's own group) means the clone escapes the per-trace clip-paths
 * and ancestor blur filters in the source art — so the glow shows its true colour
 * and isn't cropped.
 *
 * Paths that live inside non-rendered containers (<defs>, <mask>, <clipPath>, …)
 * are skipped: they aren't part of the visible picture and their CTM does not map
 * to a real on-screen position, which would otherwise place a stray clone.
 */
export function CircuitBackground({
  src,
  className,
  glowColor = 'var(--color-accent)',
  pulses = 18,
  excludeRegions = DEFAULT_EXCLUDE,
  skipDots = true,
  onReady,
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null)
  const onReadyRef = useRef(onReady)
  onReadyRef.current = onReady

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    let cancelled = false
    let raf = 0
    const tweens: gsap.core.Tween[] = []
    const reduce = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    // Start hidden so the circuit can fade into the scene once it's ready.
    host.style.opacity = '0'
    const signalReady = () => {
      if (cancelled) return
      onReadyRef.current?.()
    }
    const reveal = () => {
      if (cancelled) return
      if (reduce) host.style.opacity = '1'
      else tweens.push(gsap.to(host, { opacity: 1, duration: 0.9, ease: 'power2.out' }))
    }

    ;(async () => {
      let svgText: string
      try {
        const res = await fetch(src)
        if (!res.ok) {
          signalReady()
          return
        }
        svgText = await res.text()
      } catch {
        signalReady()
        return
      }
      if (cancelled || !hostRef.current) return

      host.innerHTML = svgText
      const svg = host.querySelector('svg')
      if (!svg) {
        signalReady()
        return
      }

      // Make the inlined SVG fill and cover its container. On large screens
      // centre it; on smaller screens anchor to the left so the corner traces
      // and the bottom-left bird stay visible instead of being cropped away.
      const isDesktop = !!window.matchMedia?.('(min-width: 1024px)').matches
      svg.removeAttribute('width')
      svg.removeAttribute('height')
      svg.setAttribute('preserveAspectRatio', `${isDesktop ? 'xMidYMid' : 'xMinYMid'} slice`)
      svg.style.width = '100%'
      svg.style.height = '100%'
      svg.style.display = 'block'

      // The circuit is now in the scene — fade it in and let the ring stop.
      reveal()
      signalReady()

      // Respect users who prefer reduced motion: show the static circuit only.
      if (reduce) return

      // Wait one frame so layout is ready before measuring geometry.
      raf = requestAnimationFrame(() => {
        if (cancelled) return

        const vb = svg.viewBox.baseVal
        const vbW = vb && vb.width ? vb.width : 1440
        const vbH = vb && vb.height ? vb.height : 810

        // Transform from screen pixels back into the SVG's viewBox coordinate
        // system. Composing this with each path's screen CTM yields the path's
        // transform *in viewBox space* — independent of how CSS sizes the SVG, so
        // the root-level overlay clones line up exactly with the original art.
        const rootScreen = svg.getScreenCTM()
        if (!rootScreen) return
        const rootInv = rootScreen.inverse()

        // True if the element is inside a non-rendered container (defs/mask/…).
        const isNonRendered = (el: Element): boolean => {
          let n: Node | null = el.parentNode
          while (n && n instanceof Element && n !== svg) {
            if (NON_RENDERED.has(n.tagName.toLowerCase())) return true
            n = n.parentNode
          }
          return false
        }

        // Circuit traces = visible stroked paths (filled shapes have no stroke).
        const traces = Array.from(svg.querySelectorAll<SVGPathElement>('path[stroke]')).filter((p) => {
          const s = p.getAttribute('stroke')
          return !!s && s !== 'none' && !isNonRendered(p)
        })
        if (traces.length === 0) return

        // Measure each trace: total length + transform/centre in viewBox coords.
        type Entry = { p: SVGPathElement; len: number; ctm: DOMMatrix; cx: number; cy: number }
        const entries: Entry[] = []
        for (const p of traces) {
          const screen = p.getScreenCTM()
          if (!screen) continue // not actually rendered
          const ctm = rootInv.multiply(screen) // path local → viewBox space
          const len = p.getTotalLength()
          if (len < 40) continue
          let bb: DOMRect
          try {
            bb = p.getBBox()
          } catch {
            continue
          }
          // Skip circular terminals / vias: small and near-square bounding box.
          if (skipDots) {
            const maxDim = Math.max(bb.width, bb.height)
            const aspect = maxDim > 0 ? Math.min(bb.width, bb.height) / maxDim : 1
            if (aspect > 0.7 && maxDim < 70) continue
          }
          const mx = bb.x + bb.width / 2
          const my = bb.y + bb.height / 2
          entries.push({
            p,
            len,
            ctm,
            cx: ctm.a * mx + ctm.c * my + ctm.e,
            cy: ctm.b * mx + ctm.d * my + ctm.f,
          })
        }

        const chosen = entries
          .filter(
            (e) =>
              !excludeRegions.some(
                (r) => e.cx >= r.x0 * vbW && e.cx <= r.x1 * vbW && e.cy >= r.y0 * vbH && e.cy <= r.y1 * vbH,
              ),
          )
          .sort((a, b) => b.len - a.len)
          .slice(0, pulses)
        if (chosen.length === 0) return

        // Unclipped overlay layer on top of the artwork.
        const overlay = document.createElementNS('http://www.w3.org/2000/svg', 'g')
        overlay.setAttribute('data-circuit-glow', '')
        svg.appendChild(overlay)

        for (const { p, len, ctm } of chosen) {
          const baseWidth = parseFloat(p.getAttribute('stroke-width') || '2') || 2
          const glow = p.cloneNode(false) as SVGPathElement
          glow.removeAttribute('id')
          glow.removeAttribute('clip-path')
          glow.setAttribute('fill', 'none')
          glow.setAttribute('stroke-linecap', 'round')
          glow.setAttribute('stroke-width', String(baseWidth + 0.75))
          glow.setAttribute('transform', `matrix(${ctm.a},${ctm.b},${ctm.c},${ctm.d},${ctm.e},${ctm.f})`)
          // Bright core with a layered glow (set via style so CSS vars resolve).
          glow.style.stroke = glowColor
          glow.style.filter = `drop-shadow(0 0 3px ${glowColor}) drop-shadow(0 0 8px ${glowColor})`

          // One short lit segment per wire: `seg` lit, then a gap the length of the
          // whole path, so exactly one pulse travels at a time.
          const seg = Math.min(120, Math.max(36, len * 0.1))
          glow.setAttribute('stroke-dasharray', `${seg} ${len}`)
          glow.setAttribute('stroke-dashoffset', String(len))
          glow.style.opacity = '1'
          overlay.appendChild(glow)

          // Constant linear speed: longer wires take proportionally longer, so
          // every pulse moves at the same pace (units/sec) instead of each wire
          // finishing in the same time regardless of length.
          const SPEED = 90 // viewBox units per second
          const duration = (len + seg) / SPEED

          // The pulse travels the wire — all pulses start together (no stagger).
          tweens.push(
            gsap.to(glow, {
              strokeDashoffset: -seg,
              duration,
              ease: 'none',
              repeat: -1,
            }),
          )
          // …while gently pulsing its brightness between 100% and 30% — a bit more
          // frequently than the travel, so the trail shimmers rather than blinking off.
          tweens.push(
            gsap.to(glow, {
              opacity: 0.3,
              duration: gsap.utils.random(1.4, 2.4),
              ease: 'sine.inOut',
              repeat: -1,
              yoyo: true,
            }),
          )
        }
      })
    })()

    return () => {
      cancelled = true
      if (raf) cancelAnimationFrame(raf)
      tweens.forEach((t) => t.kill())
      if (host) host.innerHTML = ''
    }
  }, [src, glowColor, pulses, excludeRegions, skipDots])

  return <div ref={hostRef} className={className} aria-hidden />
}

export default CircuitBackground
