import { CircleCheck, Search as SearchIcon, TriangleAlert } from 'lucide-react'
import type { SearchConnection } from '../lib/apiMore'

function when(unix?: number) {
  if (!unix) return 'never'
  const m = Math.round((Date.now() / 1000 - unix) / 60)
  if (m < 2) return 'just now'
  if (m < 90) return `${m} minutes ago`
  const h = Math.round(m / 60)
  return h < 36 ? `${h} hours ago` : `${Math.round(h / 24)} days ago`
}

/** The top line: Google's last error, the property being read, or one still to pick. */
export function statusOf(conn: SearchConnection) {
  if (conn.last_error)
    return { tone: ' bad', icon: <TriangleAlert size={20} strokeWidth={1.75} />, title: 'Google said no the last time', text: conn.last_error }
  if (conn.property)
    return {
      tone: '',
      icon: <CircleCheck size={20} strokeWidth={1.75} />,
      title: `Reading ${conn.property.replace(/^sc-domain:/, '')}`,
      text: `Last answer from Google ${when(conn.last_ok_at)}. Read when you open the Search tab, at most once an hour; nothing is kept.`,
    }
  return { tone: ' warn', icon: <SearchIcon size={20} strokeWidth={1.75} />, title: 'Connected — pick the property to read', text: 'Choose which Search Console property belongs to this site.' }
}
