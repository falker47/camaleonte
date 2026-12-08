import { useRef, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { useGameStore } from '../store/gameStore'
import RoleTag from '../components/RoleTag'
import { vibrate } from '../utils/vibrate'
import { fitFontSize } from '../utils/roundReveal'
import { springTap } from '../constants/animations'
import { ROLE_FLASH_COLORS } from '../constants/roleColors'
import talpaMascotte from '../assets/brand/talpa-mascotte.webp'
import camaleonteMascotte from '../assets/brand/camaleonte-mascotte.webp'

interface Section {
  key: string
  border: string
  title: ReactNode
  body: ReactNode
}

export default function EliminationScreen() {
  const reduceMotion = useReducedMotion()
  const eliminatedThisTurno = useGameStore(s => s.eliminatedThisTurno)
  const confirmElimination = useGameStore(s => s.confirmElimination)
  const players = useGameStore(s => s.players)
  const turno = useGameStore(s => s.turno)
  const postRiccioStrike = useGameStore(s => s.postRiccioStrike)
  const storeLinkedPartner = useGameStore(s => s.linkedEliminatedThisTurno)

  const processing = useRef(false)

  if (!eliminatedThisTurno) return null

  const { name, role } = eliminatedThisTurno
  const isCamaleonte = role === 'camaleonte'
  const isBuffoneBonus = eliminatedThisTurno.specialRole === 'buffone' && turno === 1
  const isEterno = eliminatedThisTurno.specialRole === 'eterno'
  const isRiccio = eliminatedThisTurno.specialRole === 'riccio'
  const isOracolo = eliminatedThisTurno.specialRole === 'oracolo'
  const isRomeoGiulietta = eliminatedThisTurno.specialRole === 'romeo' || eliminatedThisTurno.specialRole === 'giulietta'
  const linkedPartner = isRomeoGiulietta
    ? (storeLinkedPartner
      ?? players.find(p => (p.specialRole === 'romeo' || p.specialRole === 'giulietta') && p.id !== eliminatedThisTurno.id && !p.eliminated))
    : null

  // Count remaining impostors (excluding the one being eliminated right now)
  const remainingCamaleonti = players.filter(p => !p.eliminated && p.role === 'camaleonte' && p.id !== eliminatedThisTurno.id).length
  const remainingTalpe = players.filter(p => !p.eliminated && p.role === 'talpa' && p.id !== eliminatedThisTurno.id).length
  const remainingImpostors = remainingCamaleonti + remainingTalpe

  // Every message goes in one card, one section each, so even the busiest
  // elimination (role + special role + linked partner) fits a short phone screen.
  const sections: Section[] = []
  if (isCamaleonte) {
    sections.push({
      key: 'camaleonte',
      border: 'rgba(20, 184, 166, 0.2)',
      title: <p className="text-teal-400 font-semibold">Il Camaleonte eliminato!</p>,
      body: (
        <>
          <p className="text-slate-400 text-sm mt-1">Potrà tentare di indovinare la parola dei civili per vincere ancora.</p>
          {remainingTalpe > 0 && (
            <p className="text-orange-500/70 text-xs mt-1.5">
              Attenzione: {remainingTalpe === 1 ? 'c\'è ancora 1 talpa' : `ci sono ancora ${remainingTalpe} talpe`} in gioco!
            </p>
          )}
        </>
      ),
    })
  }
  if (role === 'talpa') {
    sections.push({
      key: 'talpa',
      border: 'rgba(234, 88, 12, 0.2)',
      title: <p className="text-orange-500 font-semibold">La Talpa scoperta!</p>,
      body: remainingImpostors > 0 ? (
        <p className="text-slate-400 text-sm mt-1">
          {remainingImpostors === 1 ? 'Resta ancora 1 impostore' : `Restano ancora ${remainingImpostors} impostori`} da trovare.
        </p>
      ) : (
        <p className="text-slate-400 text-sm mt-1">Era l'ultima!</p>
      ),
    })
  }
  if (role === 'civile' && isBuffoneBonus) {
    sections.push({
      key: 'buffone',
      border: 'rgba(239, 68, 68, 0.3)',
      title: <p className="text-red-400 font-bold text-lg">Il Buffone ride!</p>,
      body: (
        <>
          <p className="text-slate-300 text-sm mt-1">
            Eliminazione al primo turno: <span className="text-red-400 font-bold">+2 punti bonus</span>!
          </p>
          <p className="text-slate-400 text-xs mt-1.5">Era proprio quello che voleva...</p>
        </>
      ),
    })
  }
  if (role === 'civile' && !isBuffoneBonus) {
    sections.push({
      key: 'civile',
      border: 'rgba(244, 63, 94, 0.2)',
      title: <p className="text-rose-400 font-semibold">Un civile eliminato!</p>,
      body: <p className="text-slate-400 text-sm mt-1">Attenzione, gli impostori guadagnano terreno.</p>,
    })
  }
  if (isEterno) {
    sections.push({
      key: 'eterno',
      border: 'rgba(6, 182, 212, 0.3)',
      title: <p className="text-cyan-400 font-bold">L'Eterno resta presente!</p>,
      body: (
        <>
          <p className="text-slate-300 text-sm mt-1">
            Continuerà a <span className="text-cyan-400 font-bold">votare</span> e potrà decidere le parità.
          </p>
          <p className="text-slate-400 text-xs mt-1">Non darà indizi e non potrà essere votato.</p>
        </>
      ),
    })
  }
  if (isRiccio && !postRiccioStrike) {
    sections.push({
      key: 'riccio',
      border: 'rgba(234, 179, 8, 0.3)',
      title: <p className="text-yellow-400 font-bold">Il Riccio!</p>,
      body: (
        <p className="text-slate-300 text-sm mt-1">
          Se il gioco non è finito, potrà scegliere un giocatore da <span className="text-yellow-400 font-bold">eliminare</span> con sé.
        </p>
      ),
    })
  }
  if (isOracolo) {
    sections.push({
      key: 'oracolo',
      border: 'rgba(126, 34, 206, 0.3)',
      title: <p className="text-purple-400 font-bold">L'Oracolo!</p>,
      body: (
        <p className="text-slate-300 text-sm mt-1">
          Se il gioco non è finito, potrà svelare il <span className="text-purple-400 font-bold">ruolo</span> di un giocatore a sua scelta.
        </p>
      ),
    })
  }
  if (linkedPartner) {
    sections.push({
      key: 'linked',
      border: 'rgba(236, 72, 153, 0.3)',
      title: <p className="text-rose-300 font-bold">{eliminatedThisTurno.specialRole === 'romeo' ? 'Era Romeo!' : 'Era Giulietta!'}</p>,
      body: (
        <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5 text-slate-300 text-sm">
          <span>Esce anche <span className="text-rose-300 font-bold">{linkedPartner.name}</span>!</span>
          <RoleTag role={linkedPartner.role} size="md" />
        </div>
      ),
    })
  }

  return (
    <div className="flex flex-col items-center justify-center flex-1 px-5 py-[min(2rem,2.5vh)] gap-[min(2rem,3vh)]">
      {/* Background flash, skipped with "Riduci movimento" */}
      {!reduceMotion && (
        <motion.div
          className="absolute inset-0 pointer-events-none z-0"
          style={{ backgroundColor: isBuffoneBonus ? 'rgba(239,68,68,0.2)' : isRiccio ? 'rgba(234,179,8,0.15)' : isOracolo ? 'rgba(126,34,206,0.15)' : ROLE_FLASH_COLORS[role] }}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0] }}
          transition={{ duration: 0.6 }}
        />
      )}

      <div className="@container w-full flex flex-col items-center gap-2.5 relative z-10">
        <motion.div
          className="text-6xl"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 15 }}
        >
          {/* Approved sizes (112 / 96px) on normal phones, a little smaller on short screens. */}
          {isCamaleonte ? <img src={camaleonteMascotte} alt="Il Camaleonte" width={357} height={270} className="block h-[min(7rem,15vh)] w-auto" /> : role === 'talpa' ? <img src={talpaMascotte} alt="La Talpa" width={427} height={270} className="block h-[min(6rem,13vh)] w-auto" /> : isBuffoneBonus ? '🃏' : isEterno ? '🎐' : isRiccio ? '🦔' : isOracolo ? '🔮' : '😇'}
        </motion.div>
        <p className="text-slate-400 text-sm uppercase tracking-widest">
          {postRiccioStrike ? '🦔 Colpito dal Riccio' : 'Fuori dal gioco'}
        </p>
        <motion.h2
          className="w-full text-center font-black leading-tight text-white break-words"
          style={{ fontSize: fitFontSize(name, 36, 22, true) }}
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.4 }}
        >
          {name}
        </motion.h2>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="flex flex-wrap items-center justify-center gap-2"
        >
          <RoleTag role={role} size="lg" />
          {isBuffoneBonus && (
            <span className="inline-block rounded-full bg-red-500/20 border border-red-400/30 text-red-400 text-sm font-bold px-3 py-1">
              🃏 Buffone
            </span>
          )}
          {isEterno && (
            <span className="inline-block rounded-full bg-cyan-500/20 border border-cyan-400/30 text-cyan-400 text-sm font-bold px-3 py-1">
              🎐 L'Eterno
            </span>
          )}
          {isRiccio && (
            <span className="inline-block rounded-full bg-yellow-500/20 border border-yellow-400/30 text-yellow-400 text-sm font-bold px-3 py-1">
              🦔 Riccio
            </span>
          )}
          {isOracolo && (
            <span className="inline-block rounded-full bg-purple-900/20 border border-purple-700/30 text-purple-400 text-sm font-bold px-3 py-1">
              🔮 Oracolo
            </span>
          )}
        </motion.div>
      </div>

      {sections.length > 0 && (
        <motion.div
          className="glass rounded-2xl px-5 py-3.5 text-center w-full max-w-xs relative z-10"
          style={{ borderColor: sections[0].border }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          {sections.map((section, i) => (
            <div key={section.key} className={i > 0 ? 'mt-3 border-t border-white/10 pt-3' : ''}>
              {section.title}
              {section.body}
            </div>
          ))}
        </motion.div>
      )}

      <motion.button
        onClick={() => { if (processing.current) return; processing.current = true; vibrate(30); confirmElimination() }}
        className="w-full max-w-xs glass-button font-bold py-5 rounded-2xl text-lg relative z-10"
        {...springTap}
      >
        {isCamaleonte ? 'Vai al tentativo →' : 'Continua →'}
      </motion.button>
    </div>
  )
}
