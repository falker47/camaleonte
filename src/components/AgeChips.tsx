import { motion } from 'framer-motion'
import { AGE_BAND_OPTIONS } from '../constants/gameConfig'
import { springTap } from '../constants/animations'
import { byHeight } from '../utils/byHeight'
import type { AgeBand } from '../store/types'
import { BUNTING_COLORS } from './HomeDecorations'

/** One colour per age band, from the festoon (green, cyan, violet: no amber, since dark
 *  letters on amber recall a well-known adult logo). */
const AGE_COLORS: Record<AgeBand, { color: string; deep: string; ring: string }> = {
  6: { color: BUNTING_COLORS[0], deep: '#16a34a', ring: 'rgba(74,222,128,0.45)' },
  10: { color: BUNTING_COLORS[3], deep: '#0891b2', ring: 'rgba(34,211,238,0.45)' },
  14: { color: BUNTING_COLORS[2], deep: '#7c3aed', ring: 'rgba(167,139,250,0.45)' },
}

/** Chip height and text sizes: in the lobby, and smaller in the tutorial's demo. */
const SIZES = {
  lobby: { height: byHeight(2.5, 3.25), label: byHeight(1.25, 1.5), group: byHeight(0.8125, 0.9375) },
  demo: { height: byHeight(1.75, 2.25), label: byHeight(1, 1.1875), group: byHeight(0.75, 0.8125) },
}

/**
 * Age of the youngest player, as a row in the lobby under the duration: words too hard
 * or too delicate for that age are not dealt. Each choice says its age and who it is for
 * («10+ ragazzi») on one line. As a demo (the tutorial) it only shows, smaller.
 */
export function AgeChips({ ageBand, onChange, demo = false }: { ageBand: AgeBand; onChange?: (ageBand: AgeBand) => void; demo?: boolean }) {
  const size = SIZES[demo ? 'demo' : 'lobby']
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
            aria-label={`${option.value} anni, ${option.group}`}
            tabIndex={demo ? -1 : undefined}
            onClick={() => onChange?.(option.value)}
            {...(demo ? {} : springTap)}
            className="flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300"
            style={{
              height: size.height,
              background: selected ? `linear-gradient(180deg, ${tone.color}, ${tone.deep})` : 'transparent',
              boxShadow: selected ? `0 4px 12px ${tone.ring}` : 'none',
              color: selected ? '#0b1220' : tone.color,
            }}
          >
            {/* Trimmed to the capitals: Luckiest Guy sits high in its line box. */}
            <span className="font-brand leading-none [text-box:trim-both_cap_alphabetic]" style={{ fontSize: size.label }}>{option.label}</span>
            <span className={`truncate font-semibold leading-none ${selected ? '' : 'text-slate-400'}`} style={{ fontSize: size.group }}>
              {option.group}
            </span>
          </motion.button>
        )
      })}
    </div>
  )
}

/** The colour of an age band: its label, in the lobby and in the tutorial. */
export function getAgeColor(ageBand: AgeBand): string {
  return AGE_COLORS[ageBand].color
}
