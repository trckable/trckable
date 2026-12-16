// A burst of confetti in the accent's greens, on a canvas, for about three seconds. Nothing is drawn with reduced motion.
import { useEffect, useRef } from 'react'
import { reducedMotion } from '../../lib/motion'

export const PIECES = 90
const LIFE_MS = 3200
/** How strong each of the three shades of green is. */
const SHADES = [1, 0.7, 0.45]

interface Piece {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  turn: number
  spin: number
  shade: number
}

export function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || reducedMotion()) return
    const accent = getComputedStyle(canvas).getPropertyValue('--accent').trim() || '#3ddc84'
    const w = (canvas.width = canvas.clientWidth)
    const h = (canvas.height = canvas.clientHeight)
    const pieces: Piece[] = Array.from({ length: PIECES }, (_, i) => ({
      x: w / 2 + (Math.random() - 0.5) * w * 0.3,
      y: h * 0.55,
      vx: (Math.random() - 0.5) * 11,
      vy: -(6 + Math.random() * 9),
      size: 5 + Math.random() * 6,
      turn: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.3,
      shade: i % 3,
    }))
    const start = performance.now()
    let raf = 0
    const draw = (now: number) => {
      const age = now - start
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = accent
      for (const p of pieces) {
        p.vy += 0.24
        p.x += p.vx
        p.y += p.vy
        p.vx *= 0.99
        p.turn += p.spin
        ctx.globalAlpha = Math.max(0, 1 - age / LIFE_MS) * SHADES[p.shade]
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.turn)
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2)
        ctx.restore()
      }
      if (age < LIFE_MS) raf = requestAnimationFrame(draw)
      else ctx.clearRect(0, 0, w, h)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas ref={ref} className="wr-confetti" aria-hidden="true" />
}
