import { motion } from 'framer-motion'
import { MiniBunting } from './HomeDecorations'
import { caughtStamp, type RoundOutcomeKind } from '../utils/roundReveal'
import talpaMascotte from '../assets/brand/talpa-mascotte.webp'
import camaleonteMascotte from '../assets/brand/camaleonte-mascotte.webp'

interface Props {
  kind: RoundOutcomeKind
  title: string
  text: string
  accentClass: string
  /** How many Camaleonti and Talpe were in the manche (for the civilians' stamp). */
  camaleonti: number
  talpe: number
}

/**
 * Top of the end-of-manche card. Impostors win: their mascots cheer.
 * Civilians win: the impostors' mascots turn grey under a "Presi!" stamp.
 */
export default function OutcomeHeader({ kind, title, text, accentClass, camaleonti, talpe }: Props) {
  const civili = kind === 'civili'
  return (
    <div className={`relative px-4 text-center ${civili ? 'pt-12' : 'pt-5'}`}>
      <MiniBunting className={civili ? 'h-12 opacity-95' : 'h-10 opacity-40'} />

      {civili ? (
        (camaleonti > 0 || talpe > 0) && (
          <div className="relative mx-auto mb-3 flex w-fit items-end justify-center gap-3 px-4">
            {camaleonti > 0 && (
              <img src={camaleonteMascotte} alt="" width={357} height={270} className="h-16 w-auto -rotate-6 grayscale opacity-75 drop-shadow-[0_6px_10px_rgba(0,0,0,0.4)]" />
            )}
            {talpe > 0 && (
              <img src={talpaMascotte} alt="" width={427} height={270} className="h-14 w-auto rotate-6 grayscale opacity-75 drop-shadow-[0_6px_10px_rgba(0,0,0,0.4)]" />
            )}
            <motion.span
              aria-hidden="true"
              className="absolute left-1/2 bottom-0 whitespace-nowrap rounded-md border-[2.5px] border-rose-400 bg-rose-950/70 px-2 pt-1 pb-0.5 font-brand text-lg uppercase leading-none text-rose-300 [text-shadow:0_1px_0_rgba(0,0,0,0.35)]"
              initial={{ x: '-50%', y: '35%', rotate: -10, scale: 1.8, opacity: 0 }}
              animate={{ x: '-50%', y: '35%', rotate: -10, scale: 1, opacity: 1 }}
              transition={{ delay: 0.35, type: 'spring', stiffness: 420, damping: 18 }}
            >
              {caughtStamp(camaleonti, talpe)}
            </motion.span>
          </div>
        )
      ) : (
        <div className="mb-1.5 flex items-end justify-center gap-2">
          {(kind === 'camaleonte' || kind === 'impostori') && (
            <img src={camaleonteMascotte} alt="Il Camaleonte" width={357} height={270} className="h-12 w-auto drop-shadow-[0_6px_10px_rgba(0,0,0,0.4)]" />
          )}
          {(kind === 'talpa' || kind === 'impostori') && (
            <img src={talpaMascotte} alt="La Talpa" width={427} height={270} className="h-10 w-auto drop-shadow-[0_6px_10px_rgba(0,0,0,0.4)]" />
          )}
        </div>
      )}

      <h2 className="font-brand uppercase text-white text-[clamp(20px,6.2vw,26px)] leading-none [text-wrap:balance] [text-shadow:0_2px_12px_rgba(0,0,0,0.45)]">
        {title}
      </h2>
      <p className={`${accentClass} mt-1 text-sm`}>{text}</p>
    </div>
  )
}
