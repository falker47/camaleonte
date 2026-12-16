import camaleonteAvatar from '../assets/brand/camaleonte-avatar.webp'
import talpaAvatar from '../assets/brand/talpa-avatar.webp'
import civileAvatar from '../assets/brand/civile-avatar.webp'
import type { Role } from '../store/types'

const AVATARS: Record<Role, string> = {
  civile: civileAvatar,
  camaleonte: camaleonteAvatar,
  talpa: talpaAvatar,
}

const RING_COLORS: Record<Role, string> = {
  civile: 'ring-indigo-300/60',
  camaleonte: 'ring-teal-400/80',
  talpa: 'ring-orange-600/85',
}

const RING_WIDTHS = { 0: 'ring-0', 1: 'ring-1', 2: 'ring-2' } as const

/** A role's face in a circle with its colour ring. Size it with `size` (a CSS length) or with `className`. */
export function RoleAvatar({ role, ring = 1, className = '', size }: {
  role: Role
  ring?: keyof typeof RING_WIDTHS
  className?: string
  size?: string
}) {
  return (
    <img
      src={AVATARS[role]}
      alt=""
      width={128}
      height={128}
      className={`${className} shrink-0 rounded-full object-cover ${RING_WIDTHS[ring]} ${RING_COLORS[role]}`}
      style={size ? { width: size, height: size } : undefined}
    />
  )
}
