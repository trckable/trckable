// A small popover under its button, for a list of choices. It renders into the
// page body (a dialog or a scrolling card cannot clip it), takes focus when it
// opens and gives it back to the button when it closes, moves between its
// choices with the arrow keys, and on a phone is a sheet from the bottom edge
// with the page dimmed behind it.
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { usePhoneLock } from './lockScroll'
import { placePop, type PopAt } from './popPlace'
import { trapTab } from '../kit/Modal'
import './AnchoredPop.css'

const NAV = '[data-nav]:not(:disabled), [role^=menuitem]:not(:disabled)'
const phone = () => window.matchMedia('(max-width: 640px)').matches

/** Scrolls the list that holds `item` (inside `box`) just enough to show it. */
function showInList(item: HTMLElement, box: HTMLElement) {
  for (let p = item.parentElement; p && p !== box; p = p.parentElement) {
    if (p.scrollHeight <= p.clientHeight) continue
    const at = p.getBoundingClientRect()
    const it = item.getBoundingClientRect()
    if (it.top < at.top) p.scrollTop -= at.top - it.top
    else if (it.bottom > at.bottom) p.scrollTop += it.bottom - at.bottom
    return
  }
}

export function AnchoredPop({
  anchor,
  label,
  className = '',
  maxHeight = 420,
  onClose,
  onPointer,
  children,
}: {
  anchor: RefObject<HTMLElement | null>
  label: string
  className?: string
  /** The tallest it grows before it scrolls, in px. */
  maxHeight?: number
  /** Called on every way out (Escape, a click outside, the page moving). */
  onClose: () => void
  /** Pointer in and out of the panel, for one opened by hover. */
  onPointer?: { enter: () => void; leave: () => void }
  /** Given `close`: leave and put focus back on the button. */
  children: (close: () => void) => ReactNode
}) {
  const box = useRef<HTMLDivElement>(null)
  const openedAt = useRef(0)
  // Where the button was when the popover was placed: a scroll that leaves it there (the browser keeping the
  // reader's place while the content above loads) moves nothing to follow.
  const placedAt = useRef<DOMRect | null>(null)
  const [sheet] = useState(phone)
  const [at, setAt] = useState<PopAt | null>(null)
  usePhoneLock()

  const close = () => {
    onClose()
    anchor.current?.focus()
  }
  const latest = useRef(close)
  useLayoutEffect(() => {
    latest.current = close
  })

  useLayoutEffect(() => {
    const el = box.current
    const btn = anchor.current
    // On the page's top layer: no card's overflow or stacking can clip it or cover it.
    try {
      el?.showPopover()
    } catch {
      // No top layer in this browser: the high z-index lifts it.
    }
    if (!el || !btn || sheet) return
    placedAt.current = btn.getBoundingClientRect()
    setAt(placePop(btn.getBoundingClientRect(), { w: el.offsetWidth, h: el.offsetHeight }, { w: window.innerWidth, h: window.innerHeight }))
  }, [anchor, sheet])

  // In first, on what the popover marks data-autofocus, else its first choice:
  // once it is placed (a hidden element takes no focus).
  const placed = sheet || at !== null
  useEffect(() => {
    const el = box.current
    if (!el || !placed) return
    const first = el.querySelector<HTMLElement>('[data-autofocus]') ?? el.querySelector<HTMLElement>(NAV)
    // A panel that arrives with its lazy chunk can still be hidden at this moment, and a hidden
    // element takes no focus: try again on the next frames.
    let frame = 0
    let tries = 0
    const take = () => {
      first?.focus({ preventScroll: true })
      if (first && document.activeElement !== first && tries++ < 10) frame = requestAnimationFrame(take)
    }
    take()
    return () => cancelAnimationFrame(frame)
  }, [placed])

  useEffect(() => {
    openedAt.current = performance.now()
    const away = (e: MouseEvent) => {
      const t = e.target as Node
      if (!anchor.current?.contains(t) && !box.current?.contains(t)) onClose()
    }
    // Escape closes this alone: heard before the dialog underneath hears it.
    const esc = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      latest.current()
    }
    // A phone's keyboard resizes the window; only a new width is a new layout.
    const width = window.innerWidth
    const resized = () => {
      if (window.innerWidth !== width) onClose()
    }
    // A scroll under an open popover moves its button: close rather than drift.
    // One already under way when it opened is not the reader moving the page.
    // The page's own scroll counts once it has moved a little: a clamp when the page gets shorter, or a late event for a scroll that came before the popover, is not the reader.
    const y0 = window.scrollY
    const scrolled = (e: Event) => {
      // A phone's sheet hangs on the screen's edge, not on its button: the page moving behind it (a card above filling in) is no reason to close.
      if (sheet) return
      if (performance.now() - openedAt.current < 250) return
      if (e.target === document && Math.abs(window.scrollY - y0) < 40) return
      const was = placedAt.current
      const now = anchor.current?.getBoundingClientRect()
      if (was && now && Math.abs(now.top - was.top) < 2 && Math.abs(now.left - was.left) < 2) return
      if (!box.current?.contains(e.target as Node)) onClose()
    }
    document.addEventListener('mousedown', away)
    window.addEventListener('keydown', esc, true)
    window.addEventListener('resize', resized)
    window.addEventListener('scroll', scrolled, true)
    return () => {
      document.removeEventListener('mousedown', away)
      window.removeEventListener('keydown', esc, true)
      window.removeEventListener('resize', resized)
      window.removeEventListener('scroll', scrolled, true)
    }
  }, [anchor, onClose, sheet])

  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    const el = box.current
    if (!el) return
    trapTab(e, el)
    const inField = (e.target as HTMLElement).tagName === 'INPUT'
    const keep = e.key === 'Home' || e.key === 'End' ? !inField : e.key === 'ArrowDown' || e.key === 'ArrowUp'
    if (!keep) return
    e.preventDefault()
    const list = Array.from(el.querySelectorAll<HTMLElement>(NAV))
    const now = list.indexOf(document.activeElement as HTMLElement)
    const to = { ArrowDown: now + 1, ArrowUp: now - 1, Home: 0, End: list.length - 1 }[e.key] ?? now
    const next = list[(to + list.length) % list.length]
    // Focus without scrolling: the browser would scroll whatever it can reach
    // (the page too, and a scroll under an open popover closes it). Only the
    // list inside the popover is moved, to show the choice.
    next?.focus({ preventScroll: true })
    if (next) showInList(next, el)
  }

  return createPortal(
    <>
      <div className="anchored-back" aria-hidden="true" />
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- arrow keys move between the choices inside it */}
      <div
        ref={box}
        className={(`pop anchored ${sheet ? 'is-sheet ' : ''}` + className).trim()}
        role="dialog"
        popover="manual"
        aria-label={label}
        style={at ? { left: at.left, top: at.top, bottom: at.bottom, maxHeight: Math.min(maxHeight, at.room) } : { visibility: sheet ? undefined : 'hidden' }}
        onKeyDown={keys}
        onMouseEnter={onPointer?.enter}
        onMouseLeave={onPointer?.leave}
      >
        {children(close)}
      </div>
    </>,
    document.body,
  )
}
