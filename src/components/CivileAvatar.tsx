import type { CSSProperties } from 'react'

/** The Civilians' face, beside the Camaleonte and Talpa avatars: indigo circle, a person. */
export function CivileAvatar({ className = '', style }: { className?: string; style?: CSSProperties }) {
  return (
    <span className={`${className} inline-flex shrink-0 items-center justify-center rounded-full bg-indigo-500/30 ring-1 ring-indigo-300/50 text-indigo-100`} style={style}>
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-1/2 w-1/2" aria-hidden="true">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5v.5H4V20Z" />
      </svg>
    </span>
  )
}
