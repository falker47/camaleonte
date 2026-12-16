import type { Role } from '../store/types'

export const ROLE_BORDER_COLORS: Record<Role, string> = {
  civile: 'border-indigo-400/50',
  talpa: 'border-orange-500/50',
  camaleonte: 'border-teal-400/50',
}

export const ROLE_FLASH_COLORS: Record<Role, string> = {
  camaleonte: 'rgba(20,184,166,0.15)',
  talpa: 'rgba(234,88,12,0.15)',
  civile: 'rgba(99,102,241,0.15)',
}
