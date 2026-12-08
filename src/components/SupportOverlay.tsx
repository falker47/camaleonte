import { motion } from 'framer-motion'
import { useDialog } from '../hooks/useDialog'
// The store illustration, cropped above the lettering.
import camaleonteBanner from '../assets/brand/camaleonte-banner.webp'

const iconProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  className: 'h-5 w-5',
  'aria-hidden': true,
}

/** What the player never gets: one icon each, crossed out, label on two lines. */
const PROMISES = [
  {
    label: ['Niente', 'pubblicità'],
    icon: (
      <svg {...iconProps}>
        <rect x="3" y="5" width="18" height="12" rx="2" />
        <path d="M8 21h8M4 4l16 16" />
      </svg>
    ),
  },
  {
    label: ['Niente', 'acquisti'],
    icon: (
      <svg {...iconProps}>
        <path d="M3 4h2l2.4 10.2a1.5 1.5 0 0 0 1.5 1.1h7.7a1.5 1.5 0 0 0 1.4-1l1.9-6.3H6.2" />
        <circle cx="9.5" cy="19.5" r="1.2" />
        <circle cx="16.5" cy="19.5" r="1.2" />
        <path d="M4 4l16 16" />
      </svg>
    ),
  },
  {
    label: ['Nessun', 'dato raccolto'],
    icon: (
      <svg {...iconProps}>
        <path d="M12 3 5 6v5c0 4.4 3 8.3 7 9.5 4-1.2 7-5.1 7-9.5V6l-7-3Z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
  },
]

export default function SupportOverlay({ onClose }: { onClose: () => void }) {
  const { ref, titleId } = useDialog(true, onClose)

  return (
    <motion.div
      className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center px-5"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative glass-strong bg-[#191a1c] rounded-3xl w-full max-w-sm max-h-[calc(100%-1.5rem)] flex flex-col overflow-hidden focus:outline-none"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        onClick={e => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full glass text-slate-400 hover:text-white flex items-center justify-center text-sm font-bold transition-colors before:absolute before:-inset-1.5 before:content-['']"
          aria-label="Chiudi"
        >
          ✕
        </button>

        {/* One card, no scrolling: on short screens the illustration gives up height first;
            scrolling is left only as a last resort. */}
        <div className="min-h-0 overflow-y-auto flex flex-col">
          {/* The illustration fades into the card, then the letter starts. */}
          <div className="relative h-36 min-h-24 shrink overflow-hidden" aria-hidden="true">
            <img src={camaleonteBanner} alt="" width={700} height={335} className="absolute inset-0 h-full w-full object-cover" />
            <div
              className="absolute inset-0"
              style={{ background: 'linear-gradient(180deg, rgba(17,24,39,0) 92%, rgba(17,24,39,0.85) 98%, rgba(17,24,39,1))' }}
            />
          </div>

          <div className="relative -mt-1 px-5 pb-4 flex shrink-0 flex-col gap-3">
            <h2 id={titleId} className="text-white font-bold text-xl text-center">Perché è gratis?</h2>

            <ul className="grid grid-cols-3 gap-2">
              {PROMISES.map(promise => (
                <li key={promise.label.join(' ')} className="flex flex-col items-center gap-1.5 rounded-2xl border border-teal-300/15 bg-teal-400/[0.06] px-1.5 py-2 text-center">
                  <span className="text-teal-300">{promise.icon}</span>
                  {/* Always two lines, so the three tiles match. */}
                  <span className="text-[11px] font-semibold leading-tight text-slate-200 whitespace-nowrap">
                    {promise.label[0]}<br />{promise.label[1]}
                  </span>
                </li>
              ))}
            </ul>

            <div className="flex flex-col gap-2 text-sm leading-normal">
              <p className="text-slate-300">
                Credo che i giochi debbano essere divertenti e basta. I banner rovinano l'esperienza e i paywall tagliano fuori chi non può permetterseli, mentre un gioco da festa deve essere alla portata di tutti.
              </p>
              <p className="text-slate-400">
                Dietro Camaleonte ci sono mesi di design, sviluppo, test e bilanciamento, e vorrei continuare a creare giochi con la stessa filosofia. Se ti piace quello che faccio, puoi lasciarmi un piccolo contributo.
              </p>
              <p className="font-marker text-teal-200 text-base text-right -mt-1 pr-1">falker47</p>
            </div>

            <div className="flex flex-col gap-2">
              <motion.a
                href="https://www.paypal.com/paypalme/falker47"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 font-bold py-2.5 px-6 rounded-2xl text-base text-white"
                style={{
                  background: 'linear-gradient(135deg, rgba(20,184,166,0.85), rgba(16,185,129,0.9))',
                  border: '1px solid rgba(45,212,191,0.5)',
                  boxShadow: '0 8px 32px rgba(20,184,166,0.35), inset 0 1px 0 rgba(255,255,255,0.15)',
                }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              >
                <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.1 4.3 2.4h2c.7-1.3 2.2-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21Z" />
                </svg>
                Supporta il progetto
              </motion.a>
              <p className="text-slate-500 text-xs text-center">Facoltativo, tramite PayPal. Grazie di cuore a chi contribuisce.</p>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}
