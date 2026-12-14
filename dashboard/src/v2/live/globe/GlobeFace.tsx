// A visitor shown as a face (their drawn one, the same everywhere), or their country's flag when we do not know them.
import { Avatar } from '../../../components/visitor/Avatar'
import { Flag } from '../../ui/Flag'

export function GlobeFace({ visitor, country, size = 28 }: { visitor?: string; country?: string; size?: number }) {
  return visitor ? <Avatar id={visitor} size={size} /> : <span className="gface-flag" style={{ width: size, height: size }}><Flag code={country ?? ''} width={Math.round(size * 0.7)} /></span>
}
