// The chart's own size in pixels, read from its box and kept up to date as the box changes.
import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

export function useChartSize() {
  const box = useRef<SVGSVGElement>(null)
  const [size, setSize] = useState({ W: 900, H: 180 })
  useEffect(() => {
    const el = box.current
    if (!el) return
    const read = () => setSize({ W: Math.max(260, el.clientWidth || 900), H: el.clientHeight || 260 })
    read()
    const ro = new ResizeObserver(() => el.clientWidth > 0 && flushSync(read)) // out of sight (behind Live) no size: kept as it was; shown, applied before the paint
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return { box, size }
}
