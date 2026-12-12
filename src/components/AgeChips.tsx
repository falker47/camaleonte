import { motion, useReducedMotion } from 'framer-motion'
import { AGE_BAND_OPTIONS } from '../constants/gameConfig'
import type { AgeBand } from '../store/types'
import { BUNTING_COLORS } from './HomeDecorations'

/** One colour per age band, from the festoon (green, cyan, violet: no amber, since dark
 *  letters on amber recall a well-known adult logo). */
const AGE_COLORS: Record<AgeBand, { color: string; deep: string; ring: string }> = {
  6: { color: BUNTING_COLORS[0], deep: '#16a34a', ring: 'rgba(74,222,128,0.45)' },
  10: { color: BUNTING_COLORS[3], deep: '#0891b2', ring: 'rgba(34,211,238,0.45)' },
  14: { color: BUNTING_COLORS[2], deep: '#7c3aed', ring: 'rgba(167,139,250,0.45)' },
}

/** A size from `min` rem on a 640px stage to `max` rem from 900px up (see --stage-tall in App). */
const byHeight = (min: number, max: number) => `calc(${min}rem + var(--stage-tall, 0) * ${max - min}rem)`

/**
 * Age of the youngest player, as a row under the lobby's names, like the duration below
 * it: words too hard or too delicate for that age are not dealt. Each choice says its
 * age and who it is for («10+ ragazzi») on one line. As a demo (the tutorial) it only shows.
 */
export function AgeChips({ ageBand, onChange, demo = false }: { ageBand: AgeBand; onChange?: (ageBand: AgeBand) => void; demo?: boolean }) {
  const reduceMotion = useReducedMotion()
  return (
    <div role="group" aria-label="Età del più giovane" className={`glass flex w-full gap-1 rounded-2xl p-1 ${demo ? 'pointer-events-none' : ''}`}>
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
            whileTap={reduceMotion || demo ? undefined : { scale: 0.96 }}
            className="flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl transition-shadow duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300"
            style={{
              height: byHeight(1.75, 2.25),
              background: selected ? `linear-gradient(180deg, ${tone.color}, ${tone.deep})` : 'transparent',
              boxShadow: selected ? `0 4px 12px ${tone.ring}` : 'none',
              color: selected ? '#0b1220' : tone.color,
            }}
          >
            {/* Trimmed to the capitals: Luckiest Guy sits high in its line box. */}
            <span className="font-brand leading-none [text-box:trim-both_cap_alphabetic]" style={{ fontSize: byHeight(1, 1.1875) }}>{option.label}</span>
            <span className={`truncate font-semibold leading-none ${selected ? '' : 'text-slate-400'}`} style={{ fontSize: byHeight(0.75, 0.8125) }}>
              {option.group.toLowerCase()}
            </span>
          </motion.button>
        )
      })}
    </div>
  )
}

/** The colour of an age band: the dot next to its description. */
export function getAgeColor(ageBand: AgeBand): string {
  return AGE_COLORS[ageBand].color
}
