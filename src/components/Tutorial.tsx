import { useEffect, useState, type ReactNode } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
// The Home logo's chameleon without the lettering, so the rules match the brand.
import camaleonteMascotte from '../assets/brand/camaleonte-mascotte.webp'
import camaleonteAvatar from '../assets/brand/camaleonte-avatar.webp'
import talpaAvatar from '../assets/brand/talpa-avatar.webp'
import { MiniBunting } from './HomeDecorations'
import ScoreReference from './ScoreReference'
import { useDialog } from '../hooks/useDialog'
import { AGE_BAND_OPTIONS } from '../constants/gameConfig'
import type { AgeBand } from '../store/types'
import { AgeChips, getAgeColor } from './AgeChips'

type Role = 'civile' | 'talpa' | 'camaleonte'

/** Scene pieces enter one after the other, every time their step opens. */
const pop = (i: number, base = 0.15) => ({
  initial: { opacity: 0, y: 8, scale: 0.92 },
  animate: { opacity: 1, y: 0, scale: 1 },
  transition: { delay: base + i * 0.14, type: 'spring' as const, stiffness: 380, damping: 24 },
})

function CivileAvatar({ className }: { className: string }) {
  return (
    <span className={`${className} inline-flex shrink-0 items-center justify-center rounded-full bg-indigo-500/30 ring-1 ring-indigo-300/50 text-indigo-100`}>
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-1/2 w-1/2" aria-hidden="true">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5v.5H4V20Z" />
      </svg>
    </span>
  )
}

function Avatar({ role, className = 'h-9 w-9' }: { role: Role; className?: string }) {
  if (role === 'civile') return <CivileAvatar className={className} />
  const src = role === 'talpa' ? talpaAvatar : camaleonteAvatar
  const ring = role === 'talpa' ? 'ring-orange-400/60' : 'ring-teal-300/60'
  return <img src={src} alt="" width={128} height={128} className={`${className} shrink-0 rounded-full ring-1 ${ring}`} />
}

/** A tiny copy of the role card dealt in game: festoon, marker label, word. */
function MiniCard({ label, word, role, tone, i, tilt = 0 }: { label: string; word: string; role: Role; tone: string; i: number; tilt?: number }) {
  return (
    <motion.div {...pop(i)} style={{ rotate: tilt }} className="jungle-card rounded-xl w-[78px] h-[108px] flex flex-col items-center justify-end gap-1.5 pb-2">
      <MiniBunting className="h-5 opacity-50" />
      <span className={`font-marker text-[10px] leading-none ${tone}`}>{label}</span>
      <Avatar role={role} />
      <span className="font-brand text-[13px] leading-none text-white tracking-wide">{word}</span>
    </motion.div>
  )
}

/** Scenes are drawn small and shown bigger, all at the same scale. */
const SCENE_ZOOM = 1.2

/** Every scene sits on the same brand surface as the cards in game. */
function Stage({ children, zoom = SCENE_ZOOM }: { children: ReactNode; zoom?: number }) {
  return (
    <div className="jungle-card relative w-full h-[184px] rounded-2xl flex items-center justify-center overflow-hidden">
      <MiniBunting className="h-8 opacity-35" />
      <div className="relative z-10 flex items-center justify-center w-full h-full pt-4">
        <div className="flex w-full items-center justify-center" style={{ zoom }}>{children}</div>
      </div>
    </div>
  )
}

/* ── Scenes ───────────────────────────────────────────────────────── */

// Player centres, and the phone that hops from one to the next.
const SEATS = [24, 80, 136, 192]
const HOP_TIMES = [0, 0.2, 0.25, 0.45, 0.5, 0.7, 0.75, 0.95, 1]
const hop = (offset: number) => [...SEATS.flatMap(x => [x - offset, x - offset]), SEATS[0] - offset]

function PhoneScene() {
  return (
    <div className="relative w-[216px] h-[104px]">
      <motion.span
        className="absolute bottom-0 left-0 h-12 w-12 rounded-full ring-2 ring-teal-300/70 bg-teal-400/15"
        animate={{ x: hop(24) }}
        transition={{ duration: 6, times: HOP_TIMES, repeat: Infinity, ease: 'easeInOut' }}
      />
      {SEATS.map((x, i) => (
        <span key={x} className="absolute bottom-1 h-10 w-10 rounded-full bg-white/10 ring-1 ring-white/15 flex items-center justify-center text-sm font-bold text-slate-200" style={{ left: x - 20 }}>
          {'ABCD'[i]}
        </span>
      ))}
      <motion.div
        className="absolute top-0 left-0 h-12 w-8 rounded-lg bg-slate-950 ring-1 ring-white/30 p-1 shadow-[0_6px_14px_rgba(0,0,0,0.5)]"
        animate={{ x: hop(16), y: [0, 0, -8, 0, 0, -8, 0, 0, 0] }}
        transition={{ duration: 6, times: HOP_TIMES, repeat: Infinity, ease: 'easeInOut' }}
      >
        <span className="block h-full w-full rounded-[4px] bg-gradient-to-b from-teal-400/70 to-emerald-600/70" />
      </motion.div>
    </div>
  )
}

function RolesScene() {
  return (
    <div className="flex items-end gap-2">
      <MiniCard i={0} tilt={-5} label="Civile" word="FOCACCIA" role="civile" tone="text-indigo-200" />
      <MiniCard i={1} label="Talpa" word="PIZZA" role="talpa" tone="text-orange-300" />
      <MiniCard i={2} tilt={5} label="Camaleonte" word="?" role="camaleonte" tone="text-teal-200" />
    </div>
  )
}

function WordsScene() {
  return (
    <div className="flex flex-col items-center gap-2">
      <motion.span {...pop(0)} className="rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-200 ring-1 ring-amber-300/30">Categoria: Cibo</motion.span>
      <div className="flex items-center gap-3">
        <motion.div {...pop(1)} className="flex flex-col items-center gap-1">
          <div className="flex -space-x-2">
            <CivileAvatar className="h-8 w-8" /><CivileAvatar className="h-8 w-8" /><CivileAvatar className="h-8 w-8" />
          </div>
          <span className="font-brand text-lg leading-none text-white tracking-wide">FOCACCIA</span>
        </motion.div>
        <motion.span {...pop(2)} className="text-2xl font-black text-slate-400">≈</motion.span>
        <motion.div {...pop(3)} className="relative flex flex-col items-center gap-1">
          <motion.span
            className="absolute -top-4 -right-3 rounded-full bg-white px-1.5 text-xs font-black text-slate-900"
            animate={{ scale: [1, 1.15, 1] }}
            transition={{ duration: 1.6, repeat: Infinity, delay: 1 }}
          >?</motion.span>
          <Avatar role="talpa" className="h-8 w-8" />
          <span className="font-brand text-lg leading-none text-orange-200 tracking-wide">PIZZA</span>
        </motion.div>
      </div>
    </div>
  )
}

// The word is FOCACCIA: a good clue, the Talpa describing his PIZZA, the Camaleonte guessing.
const CLUES: { role: Role; who: string; text: string; mark: string; tone: string }[] = [
  { role: 'civile', who: 'Anna', text: 'Forno', mark: '✓', tone: 'bg-white/12 text-slate-100' },
  { role: 'talpa', who: 'Bruno', text: 'Mozzarella e pomodoro', mark: '?', tone: 'bg-amber-400/15 text-amber-50' },
  { role: 'camaleonte', who: 'Carla', text: 'Dolce', mark: '✗', tone: 'bg-rose-500/20 text-rose-100' },
]
const MARK_COLOR: Record<string, string> = { '✓': 'text-emerald-300', '✗': 'text-rose-300', '?': 'text-amber-300' }

function ClueScene() {
  return (
    <div className="flex w-full max-w-[250px] flex-col gap-1.5">
      {CLUES.map((clue, i) => (
        <motion.div key={clue.who} {...pop(i, 0.2)} className="flex items-center gap-1.5">
          <Avatar role={clue.role} className="h-6 w-6" />
          <span className={`rounded-2xl rounded-bl-sm px-2.5 py-1 text-[11px] font-semibold ${clue.tone}`}>
            <span className="opacity-60">{clue.who}:</span> «{clue.text}»
          </span>
          <span className={`text-xs font-black ${MARK_COLOR[clue.mark]}`}>{clue.mark}</span>
        </motion.div>
      ))}
    </div>
  )
}

function VoteScene() {
  const rows = [{ name: 'Carla', votes: 3 }, { name: 'Bruno', votes: 1 }, { name: 'Anna', votes: 0 }]
  return (
    <div className="relative flex w-full max-w-[220px] flex-col gap-1.5">
      {rows.map((row, r) => (
        <div key={row.name} className={`flex items-center gap-2.5 rounded-xl px-3 py-1 text-sm ${r === 0 ? 'bg-rose-500/20 ring-1 ring-rose-400/40 text-white font-semibold' : 'bg-white/6 text-slate-300'}`}>
          {row.name}
          <span className="flex gap-1">
            {Array.from({ length: row.votes }, (_, i) => (
              <motion.span key={i} {...pop(i, 0.2 + r * 0.1)} className="h-2 w-2 rounded-full bg-rose-300" />
            ))}
          </span>
        </div>
      ))}
      <motion.span
        initial={{ opacity: 0, scale: 1.6, rotate: -12 }}
        animate={{ opacity: 1, scale: 1, rotate: -8 }}
        transition={{ delay: 1.1, type: 'spring', stiffness: 300, damping: 18 }}
        className="absolute -top-3 -right-1 flex items-center gap-1 rounded-lg border-2 border-teal-300 bg-slate-950/90 px-1.5 py-0.5 font-brand text-[11px] leading-[1.05] tracking-wide text-teal-200"
      >
        <Avatar role="camaleonte" className="h-5 w-5" />
        <span className="flex flex-col"><span>ERA IL</span><span>CAMALEONTE!</span></span>
      </motion.span>
    </div>
  )
}

function LastChanceScene() {
  return (
    <div className="flex items-center gap-3">
      <motion.img {...pop(0)} src={camaleonteMascotte} alt="" width={357} height={270} className="h-[84px] w-auto drop-shadow-[0_8px_16px_rgba(0,0,0,0.45)]" />
      <div className="flex flex-col items-start gap-2">
        <motion.span
          className="rounded-full bg-amber-400/20 px-2 py-0.5 text-xs font-bold text-amber-200 tabular-nums"
          animate={{ opacity: [1, 0.55, 1] }}
          transition={{ duration: 1, repeat: Infinity }}
        >
          ⏱ 60 secondi
        </motion.span>
        <div className="flex items-center gap-1.5 rounded-lg border border-teal-300/40 bg-slate-950/70 px-2.5 py-1">
          <motion.span
            className="font-brand text-base leading-none tracking-wide text-white whitespace-nowrap"
            initial={{ clipPath: 'inset(0 100% 0 0)' }}
            animate={{ clipPath: 'inset(0 0% 0 0)' }}
            transition={{ delay: 0.5, duration: 1, ease: 'linear' }}
          >
            FOCACCIA
          </motion.span>
          <motion.span {...pop(0, 1.6)} className="text-sm font-black text-emerald-300">✓</motion.span>
        </div>
      </div>
    </div>
  )
}

const GOALS: { role: Role; name: string; goal: string; color: string }[] = [
  { role: 'civile', name: 'Civili', goal: 'eliminano tutti gli impostori', color: 'text-indigo-200' },
  { role: 'talpa', name: 'Talpa', goal: 'resta in gioco fino alla soglia', color: 'text-orange-300' },
  { role: 'camaleonte', name: 'Camaleonte', goal: 'resta fino alla soglia o indovina la parola', color: 'text-teal-200' },
]

function WinScene() {
  return (
    <div className="flex w-full flex-col gap-1.5 px-3">
      {GOALS.map((row, i) => (
        <motion.div key={row.name} {...pop(i)} className="flex items-center gap-2 rounded-xl bg-slate-950/40 px-2 py-1 text-left">
          <Avatar role={row.role} className="h-7 w-7" />
          <span className="text-[11px] leading-tight text-slate-300"><span className={`font-bold ${row.color}`}>{row.name}</span> · {row.goal}</span>
        </motion.div>
      ))}
    </div>
  )
}

/** What each age band adds: a band deals its own words and those of the younger ones. */
const AGE_CONTENTS: Record<AgeBand, string> = {
  6: 'Parole semplici',
  10: 'Parole più difficili',
  14: 'Alcol, violenza, azzardo',
}

/** The lobby's own age chips, moving from one band to the next by themselves; below, what
    is in the deck at that age and what is left out. */
function CustomScene() {
  const [age, setAge] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setAge(a => (a + 1) % AGE_BAND_OPTIONS.length), 2000)
    return () => clearInterval(timer)
  }, [])

  const chosen = AGE_BAND_OPTIONS[age].value
  return (
    <motion.div {...pop(0, 0.1)} className="flex w-full max-w-[300px] flex-col items-center gap-2.5 rounded-2xl border border-white/10 bg-slate-950/55 px-3 py-3">
      <AgeChips demo ageBand={chosen} />
      <ul className="m-0 flex w-full max-w-[230px] list-none flex-col gap-1 p-0">
        {AGE_BAND_OPTIONS.map(option => {
          const included = option.value <= chosen
          return (
            <li key={option.value} className={`flex items-center gap-2 text-xs leading-tight transition-opacity duration-300 ${included ? 'text-slate-100' : 'text-slate-500 opacity-60'}`}>
              <span className={`w-3 shrink-0 text-center font-black ${included ? 'text-emerald-300' : 'text-slate-500'}`}>{included ? '✓' : '✕'}</span>
              <span className="w-7 shrink-0 font-brand leading-none" style={{ color: getAgeColor(option.value) }}>{option.label}</span>
              <span className={included ? '' : 'line-through'}>{AGE_CONTENTS[option.value]}</span>
            </li>
          )
        })}
      </ul>
    </motion.div>
  )
}

const SPECIAL_ROLES = [
  { emoji: '🔮', name: "L'Oracolo" },
  { emoji: '🦔', name: 'Il Riccio' },
  { emoji: '⚔️', name: 'I Duellanti' },
  { emoji: '🃏', name: 'Il Buffone' },
  { emoji: '🎐', name: "L'Eterno" },
  { emoji: '💕', name: 'Romeo e Giulietta' },
]

function SpecialScene() {
  return (
    <div className="grid w-full grid-cols-3 gap-1.5 px-2">
      {SPECIAL_ROLES.map((role, i) => (
        <motion.div key={role.name} {...pop(i, 0.1)} className="flex h-[52px] flex-col items-center justify-center rounded-xl bg-slate-950/40 ring-1 ring-white/10 px-1">
          <span className="text-xl leading-none">{role.emoji}</span>
          <span className="mt-1 text-[10px] font-semibold leading-tight text-slate-100 text-center">{role.name}</span>
        </motion.div>
      ))}
    </div>
  )
}

/* ── Steps, in the order a game goes ──────────────────────────────── */

const STEPS: { title: string; text: string; Scene: () => ReactNode; scoreLink?: boolean; zoom?: number }[] = [
  {
    title: 'Un telefono per tutti',
    text: 'Si gioca da 3 a 12 con un solo telefono. A turno ognuno lo prende, guarda la sua carta senza farla vedere e lo passa al vicino. Una manche dura dai 5 ai 15 minuti.',
    Scene: PhoneScene,
  },
  {
    title: 'Tre ruoli',
    text: 'I Civili ricevono tutti la stessa parola. La Talpa ne riceve una diversa e non sa di essere la Talpa. Il Camaleonte non riceve nessuna parola, e lo sa. Fino a 5 giocatori si parte senza Talpa; in 3 o 4 il Camaleonte vede anche la categoria della parola.',
    Scene: RolesScene,
  },
  {
    title: 'Due parole simili',
    text: 'La parola della Talpa somiglia a quella dei Civili, per esempio Pizza invece di Focaccia. Per questo nessuno sa con certezza da che parte sta, e la Talpa può accorgersene solo ascoltando gli indizi degli altri.',
    Scene: WordsScene,
  },
  {
    title: 'Gli indizi',
    text: 'Il gioco indica chi inizia, poi a turno ognuno dice una parola o una frase breve, abbastanza vicina da farsi riconoscere e abbastanza lontana da non svelare la parola. Il Camaleonte deve inventare, e un indizio che c\'entra poco può tradirlo.',
    Scene: ClueScene,
  },
  {
    title: 'Il voto',
    text: 'Dopo gli indizi discutete e votate chi eliminare. Lo scopo è far fuori tutti gli impostori, Talpa e Camaleonte. Con un pareggio si rivota tra i pari e, se il pareggio resta, decide la sorte.',
    Scene: VoteScene,
  },
  {
    title: 'L\'ultima chance',
    text: 'Il Camaleonte eliminato ha 60 secondi per indovinare la parola dei Civili e prendere punti lo stesso. Per questo conviene scovarlo presto, perché più indizi ascolta, più gli è facile indovinare.',
    Scene: LastChanceScene,
  },
  {
    title: 'Chi vince',
    text: 'La manche finisce quando escono tutti gli impostori oppure quando almeno un impostore arriva alla fine, cioè alla soglia di 2, 3 o 4 giocatori rimasti, a seconda di quanti eravate all\'inizio.',
    Scene: WinScene,
    scoreLink: true,
  },
  {
    title: 'Parole su misura',
    text: 'Accanto a «Giocatori» scegli l\'età del più giovane: ogni età aggiunge parole a quelle delle età più piccole. Dal pulsante Categorie scegli da dove pescarle, anche dalle vostre: «Le nostre parole».',
    Scene: CustomScene,
    // The lobby's age chips at their real size.
    zoom: 1,
  },
  {
    title: 'Ruoli speciali',
    text: 'Sempre nel setup puoi aggiungere sei ruoli con un potere in più, pensati per chi ha già qualche partita alle spalle.',
    Scene: SpecialScene,
  },
]

const swipeThreshold = 50

const slideVariants = {
  enter: (dir: number) => ({ x: dir > 0 ? 300 : -300, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir > 0 ? -300 : 300, opacity: 0 }),
}

export default function Tutorial({ onClose }: { onClose: () => void }) {
  const { ref } = useDialog(true, onClose)

  const [step, setStep] = useState(0)
  const [direction, setDirection] = useState(0)
  const [showScoreRef, setShowScoreRef] = useState(false)
  const { title, text, Scene, scoreLink, zoom } = STEPS[step]

  const go = (next: number) => {
    if (next < 0 || next >= STEPS.length) return
    setDirection(next > step ? 1 : -1)
    setStep(next)
  }

  return (
    <motion.div
      className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center px-3"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label="Come si gioca"
        tabIndex={-1}
        className="relative glass-strong bg-[#191a1c] rounded-3xl w-full max-w-sm flex flex-col overflow-hidden focus:outline-none"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      >
        <div className="flex items-center justify-between px-4 pt-4 pb-2">
          <span className="text-xs font-semibold text-slate-400 tabular-nums">{step + 1} di {STEPS.length}</span>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full glass text-slate-400 hover:text-white flex items-center justify-center text-sm font-bold transition-colors relative before:absolute before:-inset-1.5 before:content-['']"
            aria-label="Chiudi"
          >
            ✕
          </button>
        </div>

        {/* Fixed height: the buttons stay put from one step to the next. */}
        <div
          className="relative px-4 pb-3 h-[404px] flex items-start"
          onPointerDown={(e) => {
            const startX = e.clientX
            const onUp = (ev: PointerEvent) => {
              const dx = ev.clientX - startX
              if (dx < -swipeThreshold) go(step + 1)
              else if (dx > swipeThreshold) go(step - 1)
              window.removeEventListener('pointerup', onUp)
            }
            window.addEventListener('pointerup', onUp)
          }}
        >
          {/* The first step does not slide in, but its scene must still play: initial={false}
              on AnimatePresence would freeze every animation inside it at its last frame. */}
          <AnimatePresence mode="popLayout" custom={direction}>
            <motion.div
              key={step}
              custom={direction}
              variants={slideVariants}
              initial={direction === 0 ? false : 'enter'}
              animate="center"
              exit="exit"
              transition={{
                x: { type: 'spring', stiffness: 200, damping: 28 },
                opacity: { duration: 0.25 },
              }}
              className="flex flex-col items-center text-center gap-2.5 w-full"
            >
              <div aria-hidden="true" className="w-full"><Stage zoom={zoom}><Scene /></Stage></div>
              <h3 className="mt-0.5 text-white font-bold text-xl leading-tight">{title}</h3>
              <p className="text-slate-300 text-[15px] leading-relaxed">{text}</p>
              {scoreLink && (
                <button
                  onClick={() => setShowScoreRef(true)}
                  className="text-teal-400 text-sm font-semibold underline underline-offset-2 hover:text-teal-300 transition-colors"
                >
                  Tabella punteggi
                </button>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Dots */}
        <div className="flex justify-center gap-1.5 pb-3">
          {STEPS.map((_, i) => (
            <button
              key={i}
              onClick={() => go(i)}
              className={`h-1.5 rounded-full transition-all ${i === step ? 'bg-teal-400 w-5' : 'bg-slate-600 w-1.5'}`}
              aria-label={`Passo ${i + 1}`}
            />
          ))}
        </div>

        {/* Nav buttons */}
        <div className="flex gap-3 px-4 pb-4">
          {step > 0 ? (
            <button
              onClick={() => go(step - 1)}
              className="glass-button-secondary flex-1 py-3 rounded-2xl text-sm transition-colors"
            >
              Indietro
            </button>
          ) : (
            <div className="flex-1" />
          )}
          {step < STEPS.length - 1 ? (
            <button
              onClick={() => go(step + 1)}
              className="glass-button flex-1 py-3 rounded-2xl text-sm transition-colors"
            >
              Avanti
            </button>
          ) : (
            <button
              onClick={onClose}
              className="glass-button flex-1 py-3 rounded-2xl text-sm transition-colors"
            >
              Ho capito!
            </button>
          )}
        </div>
      </motion.div>
      <AnimatePresence>
        {showScoreRef && <ScoreReference onClose={() => setShowScoreRef(false)} />}
      </AnimatePresence>
    </motion.div>
  )
}
