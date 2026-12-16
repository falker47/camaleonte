import { motion } from 'framer-motion'
import { useGameStore } from '../store/gameStore'
import type { Player, SpecialRole } from '../store/types'
import { useAnimatedValue } from '../hooks/useAnimatedValue'
import { arrangeImpostors, fitFontSize, fitLineFontSize, getRoundOutcomeKind, isRoundWinner } from '../utils/roundReveal'
import { RoleAvatar } from './RoleAvatar'
import camaleonteAvatar from '../assets/brand/camaleonte-avatar.webp'
import talpaAvatar from '../assets/brand/talpa-avatar.webp'

const SPECIAL_ICON: Record<SpecialRole, string> = {
  buffone: '🃏', eterno: '🎐', duellante: '⚔️', romeo: '💕', giulietta: '💕', riccio: '🦔', oracolo: '🔮',
}

const TEAM = {
  camaleonte: { label: 'Il Camaleonte', text: 'text-teal-300', avatar: camaleonteAvatar, won: 'bg-teal-400/[0.10] ring-1 ring-teal-300/45' },
  talpa: { label: 'La Talpa', text: 'text-orange-300', avatar: talpaAvatar, won: 'bg-orange-400/[0.10] ring-1 ring-orange-300/45' },
} as const
const CIVILI_WON = 'bg-indigo-400/[0.10] ring-1 ring-indigo-300/45'
const PLAIN = 'bg-black/20 ring-1 ring-white/8'

function RoundPoints({ value, className = '' }: { value: number; className?: string }) {
  const shown = useAnimatedValue(value, 0)
  const color = value > 0 ? 'text-emerald-400' : value < 0 ? 'text-rose-400' : 'text-slate-400'
  return (
    <span className={`font-black tabular-nums shrink-0 ${color} ${className}`}>
      {value > 0 ? `+${shown}` : value < 0 ? shown : '0'}
    </span>
  )
}

function WinPill({ plural = false }: { plural?: boolean }) {
  return (
    <span className="rounded-full border border-amber-300/30 bg-amber-300/15 px-1.5 py-px text-[10px] font-black uppercase tracking-wide text-amber-200">
      {plural ? 'vincono' : 'vince'}
    </span>
  )
}

function SpecialIcon({ role, className = '' }: { role?: SpecialRole; className?: string }) {
  if (!role) return null
  return <span role="img" aria-label={role} className={className}>{SPECIAL_ICON[role]}</span>
}

/**
 * End-of-manche unmasking, always open: the secret words, then every impostor
 * with outcome and points, then the civilians. It has no surface of its own:
 * the screen around it gives the card.
 */
export default function RoundReveal({ className = '' }: { className?: string }) {
  const players = useGameStore(s => s.players)
  const wordPair = useGameStore(s => s.wordPair)
  const correctIds = useGameStore(s => s.camaleonteCorrectIds)
  const roundScores = useGameStore(s => s.roundScores)
  const winner = useGameStore(s => s.winner)
  const config = useGameStore(s => s.config)

  if (!wordPair) return null

  const kind = getRoundOutcomeKind(players, winner, correctIds, config)
  const civili = players.filter(p => p.role === 'civile')
  const talpaWords = [...new Set(players.filter(p => p.role === 'talpa').map(p => p.word).filter((w): w is string => w !== null))]
  // One size for every secret word, set by the longest, so none looks less important.
  const wordSize = fitFontSize([wordPair.wordA, ...talpaWords].join(' '), 20)
  const points = (p: Player) => roundScores[p.name] ?? 0

  const duelists = players.filter(p => p.specialRole === 'duellante')
  const duelNote = (p: Player): { text: string; className: string } | null => {
    if (p.specialRole !== 'duellante' || duelists.length !== 2) return null
    const opponent = duelists.find(d => d.id !== p.id)
    if (!opponent || (!p.eliminated && !opponent.eliminated)) return null
    if (p.eliminated && opponent.eliminated) {
      if (p.eliminatedInTurno == null || opponent.eliminatedInTurno == null || p.eliminatedInTurno === opponent.eliminatedInTurno) {
        return { text: 'duello pari', className: 'text-slate-400' }
      }
      return p.eliminatedInTurno < opponent.eliminatedInTurno
        ? { text: 'duello perso', className: 'text-rose-300' }
        : { text: 'duello vinto', className: 'text-blue-300' }
    }
    return p.eliminated ? { text: 'duello perso', className: 'text-rose-300' } : { text: 'duello vinto', className: 'text-blue-300' }
  }
  const note = (p: Player) =>
    p.specialRole === 'buffone' && p.eliminatedInTurno === 1 ? { text: 'bonus buffone', className: 'text-red-300' } : duelNote(p)

  // `short` + `detail` are the half-width tile version: role and outcome on one line, the rest below.
  const impostorStatus = (p: Player): { text: string; short: string; detail?: string; className: string } => {
    if (p.role === 'camaleonte') {
      if (correctIds.includes(p.id)) return { text: 'ha indovinato la parola', short: 'ha indovinato', className: 'text-emerald-300' }
      return p.eliminated
        ? { text: 'eliminato', short: 'eliminato', className: 'text-slate-400' }
        : { text: 'sopravvissuto', short: 'sopravvissuto', className: 'text-teal-200' }
    }
    if (p.eliminated) {
      return points(p) > 0
        ? { text: 'eliminata, punti parziali', short: 'eliminata', detail: 'punti parziali', className: 'text-slate-400' }
        : { text: 'eliminata', short: 'eliminata', className: 'text-slate-400' }
    }
    return { text: 'sopravvissuta', short: 'sopravvissuta', className: 'text-orange-200' }
  }

  const talpaWord = (p: Player) =>
    p.role === 'talpa' && talpaWords.length > 1 && p.word
      ? <p className="text-[11px] text-slate-300">parola <span className="font-bold text-white">{p.word}</span></p>
      : null
  const avatarClass = (p: Player) => (p.eliminated && !correctIds.includes(p.id) ? 'opacity-60 grayscale' : '')

  // Role and outcome on one line ("Il Camaleonte eliminato"); both tiles of a row
  // share the size that fits the longer of the two lines.
  const tileLine = (p: Player) => `${TEAM[p.role === 'camaleonte' ? 'camaleonte' : 'talpa'].label} ${impostorStatus(p).short}`
  const tileLineSize = (row: Player[]) => `min(${row.map(p => fitLineFontSize(tileLine(p), 11, 9)).join(', ')})`

  // Two impostors side by side: avatar on top, name, role and outcome, points.
  const renderTile = (p: Player, lineSize: string) => {
    const team = TEAM[p.role === 'camaleonte' ? 'camaleonte' : 'talpa']
    const won = isRoundWinner(p, kind, correctIds)
    const status = impostorStatus(p)
    const extra = note(p)
    return (
      <div key={p.id} className={`@container relative min-w-0 flex flex-col items-center rounded-xl px-2 pt-2.5 pb-2 text-center ${won ? team.won : PLAIN}`}>
        {won && <span className="absolute top-1.5 right-1.5"><WinPill /></span>}
        <img src={team.avatar} alt="" width={44} height={44} className={`h-11 w-11 rounded-full ${avatarClass(p)}`} />
        <p className="mt-1.5 w-full text-base font-black leading-tight text-white break-words" style={{ fontSize: fitFontSize(p.name, 17) }}>
          {p.name}{p.specialRole ? ' ' : null}<SpecialIcon role={p.specialRole} className="text-xs font-normal" />
        </p>
        <p className="w-full leading-snug" style={{ fontSize: lineSize }}>
          <span className={`font-semibold ${team.text}`}>{team.label}</span>{' '}
          <span className={status.className}>{status.short}</span>
        </p>
        {(status.detail || extra) && (
          <p className="text-[11px] leading-snug">
            {status.detail && <span className={status.className}>{status.detail}</span>}
            {status.detail && extra && <span className="text-slate-500"> · </span>}
            {extra && <span className={extra.className}>{extra.text}</span>}
          </p>
        )}
        {talpaWord(p)}
        <RoundPoints value={points(p)} className="mt-0.5 text-sm" />
      </div>
    )
  }

  // An impostor alone gets the whole row. Its name may shrink to 10px: only a single
  // word of about 16 capitals or more gets that small, and it then stays whole.
  const renderRow = (p: Player) => {
    const team = TEAM[p.role === 'camaleonte' ? 'camaleonte' : 'talpa']
    const won = isRoundWinner(p, kind, correctIds)
    const status = impostorStatus(p)
    const extra = note(p)
    return (
      <div key={p.id} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${won ? team.won : PLAIN}`}>
        <img src={team.avatar} alt="" width={48} height={48} className={`h-12 w-12 shrink-0 rounded-full ${avatarClass(p)}`} />
        <div className="@container min-w-0 flex-1">
          <p className="text-lg font-black leading-tight text-white break-words" style={{ fontSize: fitFontSize(p.name, 19, 10) }}>
            {p.name}{p.specialRole ? ' ' : null}<SpecialIcon role={p.specialRole} className="text-xs font-normal" />
          </p>
          <p className="text-xs leading-snug">
            <span className={`font-semibold ${team.text}`}>{team.label}</span>
            <span className={status.className}> · {status.text}</span>
            {extra && <span className={extra.className}> · {extra.text}</span>}
          </p>
          {talpaWord(p)}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          {won && <WinPill />}
          <RoundPoints value={points(p)} className="text-base" />
        </div>
      </div>
    )
  }

  const civiliWon = kind === 'civili'

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15, duration: 0.35, ease: 'easeOut' }}
      className={`flex flex-col gap-2 text-left ${className}`}
    >
      <div className={`grid gap-2 ${talpaWords.length > 0 ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <div className={`@container min-w-0 rounded-xl px-3 py-2 ${PLAIN}`}>
          <p className="flex items-center gap-1 text-[11px] font-semibold text-indigo-300">
            <RoleAvatar role="civile" ring={0} className="h-4 w-4" />Parola dei civili
          </p>
          <p className="text-lg font-black leading-tight text-white break-words" style={{ fontSize: wordSize }}>{wordPair.wordA}</p>
        </div>
        {talpaWords.length > 0 && (
          <div className={`@container min-w-0 rounded-xl px-3 py-2 ${PLAIN}`}>
            <p className="flex items-center gap-1 text-[11px] font-semibold text-orange-300">
              <RoleAvatar role="talpa" ring={0} className="h-4 w-4" />{talpaWords.length > 1 ? 'Parole delle Talpe' : 'Parola della Talpa'}
            </p>
            {talpaWords.map(word => (
              <p key={word} className="text-lg font-black leading-tight text-white break-words" style={{ fontSize: wordSize }}>{word}</p>
            ))}
          </div>
        )}
      </div>

      {arrangeImpostors(players).map(row => row.length === 2
        ? <div key={row[0].id} className="grid grid-cols-2 gap-2">{row.map(p => renderTile(p, tileLineSize(row)))}</div>
        : renderRow(row[0]))}

      {civili.length > 0 && (
        <div className={`rounded-xl px-3 py-2.5 ${civiliWon ? CIVILI_WON : PLAIN}`}>
          <div className="mb-2 flex items-center gap-1.5">
            <RoleAvatar role="civile" className="h-6 w-6" />
            <span className="text-[11px] font-bold uppercase tracking-wide text-indigo-300">I Civili</span>
            {civiliWon && <WinPill plural />}
          </div>
          <ul className="flex flex-wrap gap-1.5">
            {civili.map(p => {
              const extra = note(p)
              return (
                <li key={p.id} className="inline-flex items-center gap-1 rounded-lg border border-white/8 bg-white/[0.06] px-2 py-1 text-xs">
                  <SpecialIcon role={p.specialRole} />
                  <span className={p.eliminated ? 'text-slate-400 line-through' : 'font-medium text-white'}>{p.name}</span>
                  {extra && <span className={`text-[10px] ${extra.className}`}>{extra.text}</span>}
                  <RoundPoints value={points(p)} />
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </motion.div>
  )
}
