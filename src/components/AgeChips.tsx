import { motion, useReducedMotion } from 'framer-motion'
import { AGE_BAND_OPTIONS } from '../constants/gameConfig'
import type { AgeBand } from '../store/types'
import { BUNTING_COLORS } from './HomeDecorations'

/** One colour per age band, from the festoon (green, cyan, violet: no amber, since dark
 *  letters on amber recall a well-known adult logo). */
const AGE_COLORS: Record<AgeBand, { color: string; deep: string; soft: string; ring: string }> = {
  6: { color: BUNTING_COLORS[0], deep: '#16a34a', soft: 'rgba(74,222,128,0.12)', ring: 'rgba(74,222,128,0.45)' },
  10: { color: BUNTING_COLORS[3], deep: '#0891b2', soft: 'rgba(34,211,238,0.12)', ring: 'rgba(34,211,238,0.45)' },
  14: { color: BUNTING_COLORS[2], deep: '#7c3aed', soft: 'rgba(167,139,250,0.12)', ring: 'rgba(167,139,250,0.45)' },
}

/** A size from `min` rem on a 640px stage to `max` rem from 900px up (see --stage-tall in App). */
const byHeight = (min: number, max: number) => `calc(${min}rem + var(--stage-tall, 0) * ${max - min}rem)`

/**
 * Age of the youngest player, on the lobby's «Giocatori» line: words too hard or too
 * delicate for it are not dealt. 28px tall on the smallest phones, where the lobby has
 * no pixel to spare, 36px from 900px up. As a demo (the tutorial) it only shows.
 */
export function AgeChips({ ageBand, onChange, demo = false }: { ageBand: AgeBand; onChange?: (ageBand: AgeBand) => void; demo?: boolean }) {
  const reduceMotion = useReducedMotion()
  return (
    <div role="group" aria-label="Età del più giovane" className={`flex shrink-0 items-center gap-1.5 ${demo ? 'pointer-events-none' : ''}`}>
      <span aria-hidden="true" className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-wide text-slate-400">Più giovane</span>
      <div className="flex gap-1">
        {AGE_BAND_OPTIONS.map(option => {
          const selected = option.value === ageBand
          const tone = AGE_COLORS[option.value]
          return (
            <motion.button
              key={option.value}
              type="button"
              aria-pressed={selected}
              aria-label={`${option.value} anni, ${option.group.toLowerCase()}`}
              tabIndex={demo ? -1 : undefined}
              onClick={() => onChange?.(option.value)}
              whileTap={reduceMotion || demo ? undefined : { scale: 0.94 }}
              className="flex items-center justify-center rounded-lg px-1 pt-px font-brand leading-none transition-shadow duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300"
              style={{
                height: byHeight(1.75, 2.25),
                minWidth: byHeight(2.25, 2.75),
                fontSize: selected ? byHeight(0.9375, 1.125) : byHeight(0.8125, 1),
                background: selected ? `linear-gradient(180deg, ${tone.color}, ${tone.deep})` : tone.soft,
                boxShadow: selected ? `0 4px 12px ${tone.ring}` : `inset 0 0 0 1px ${tone.ring}`,
                color: selected ? '#0b1220' : tone.color,
              }}
            >
              {option.label}
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}

/** The colour of an age band: the dot next to its description. */
export function getAgeColor(ageBand: AgeBand): string {
  return AGE_COLORS[ageBand].color
}
