import type { CSSProperties } from 'react'
import camaleonteAvatar from '../assets/brand/camaleonte-avatar.webp'
import talpaAvatar from '../assets/brand/talpa-avatar.webp'
import type { Role } from '../store/types'

const RING_COLORS: Record<Role, string> = {
  civile: 'ring-indigo-300/60',
  camaleonte: 'ring-teal-400/80',
  talpa: 'ring-orange-600/85',
}

const RING_WIDTHS = { 0: 'ring-0', 1: 'ring-1', 2: 'ring-2' } as const

/** A role's face in a circle with its colour ring: the Camaleonte and Talpa pictures, the
 *  Civilians an indigo circle with a person. Size it with `className` or `style`. */
export function RoleAvatar({ role, ring = 1, className = '', style }: {
  role: Role
  ring?: keyof typeof RING_WIDTHS
  className?: string
  style?: CSSProperties
}) {
  const classes = `${className} shrink-0 rounded-full ${RING_WIDTHS[ring]} ${RING_COLORS[role]}`
  if (role === 'civile') {
    return (
      <span className={`${classes} inline-flex items-center justify-center bg-indigo-500/30 text-indigo-100`} style={style}>
        <svg viewBox="0 0 24 24" fill="currentColor" className="h-1/2 w-1/2" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5v.5H4V20Z" />
        </svg>
      </span>
    )
  }
  return (
    <img
      src={role === 'talpa' ? talpaAvatar : camaleonteAvatar}
      alt=""
      width={128}
      height={128}
      className={`${classes} object-cover`}
      style={style}
    />
  )
}
