/**
 * «+» and «−» drawn rather than typed: a font's glyphs sit off a round button's centre,
 * these sit right in it at any size.
 */
export function SignIcon({ sign, size, className = '' }: { sign: '+' | '−'; size: string; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.25}
      strokeLinecap="round"
      className={`block shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <path d={sign === '+' ? 'M3 8h10M8 3v10' : 'M3 8h10'} />
    </svg>
  )
}
