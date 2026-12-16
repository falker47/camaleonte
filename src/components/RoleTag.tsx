import type { Role } from '../store/types'
import { RoleAvatar } from './RoleAvatar'

interface Props {
  role: Role
  size?: 'sm' | 'md' | 'lg'
  plural?: boolean
  /** The role's face before the name, where no picture of it is around. */
  face?: boolean
}

const CONFIG: Record<Role, { label: string; pluralLabel: string; classes: string }> = {
  civile: {
    label: 'Custode',
    pluralLabel: 'Custodi',
    classes: 'bg-indigo-500/20 border border-indigo-400/30 text-indigo-300',
  },
  talpa: {
    label: 'La Talpa',
    pluralLabel: 'Le Talpe',
    classes: 'bg-orange-600/20 border border-orange-500/30 text-orange-400',
  },
  camaleonte: {
    label: 'Il Camaleonte',
    pluralLabel: 'I Camaleonti',
    classes: 'bg-teal-500/20 border border-teal-400/30 text-teal-300',
  },
}

export default function RoleTag({ role, size = 'md', plural = false, face = false }: Props) {
  const { label, pluralLabel, classes } = CONFIG[role]
  const sizeClasses =
    size === 'sm' ? `text-xs py-0.5 pr-2 ${face ? 'pl-0.5' : 'pl-2'}` :
    size === 'lg' ? `text-lg py-1.5 pr-4 ${face ? 'pl-1.5' : 'pl-4'}` :
    `text-sm py-1 pr-3 ${face ? 'pl-1' : 'pl-3'}`
  return (
    <span className={`rounded-full font-bold ${classes} ${sizeClasses} ${face ? 'inline-flex items-center gap-1.5' : 'inline-block'}`}>
      {face && <RoleAvatar role={role} ring={0} className="size-[1.4em]" />}
      {plural ? pluralLabel : label}
    </span>
  )
}
