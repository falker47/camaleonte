import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { useGameStore } from '../store/gameStore'
import ConfirmDialog from '../components/ConfirmDialog'
import RoleTag from '../components/RoleTag'
import { RoleAvatar } from '../components/RoleAvatar'
import { AVATAR_COLORS } from '../constants/avatarColors'
import { springTap } from '../constants/animations'
import { MiniBunting } from '../components/HomeDecorations'
import talpaMascotte from '../assets/brand/talpa-mascotte.webp'
import camaleonteMascotte from '../assets/brand/camaleonte-mascotte.webp'

// Same chip colours as on the distribution card, readable on the jungle surface.
const SPECIAL_ROLE_BADGES: Record<string, { emoji: string; label: string; classes: string }> = {
  buffone: { emoji: '🃏', label: 'Buffone', classes: 'bg-red-500/20 border-red-400/35 text-red-300' },
  eterno: { emoji: '🎐', label: 'L\'Eterno', classes: 'bg-cyan-500/20 border-cyan-400/35 text-cyan-300' },
  duellante: { emoji: '⚔️', label: 'Duellante', classes: 'bg-blue-500/20 border-blue-400/35 text-blue-300' },
  romeo: { emoji: '💕', label: 'Romeo', classes: 'bg-rose-400/20 border-rose-300/35 text-rose-300' },
  giulietta: { emoji: '💕', label: 'Giulietta', classes: 'bg-rose-400/20 border-rose-300/35 text-rose-300' },
  riccio: { emoji: '🦔', label: 'Riccio', classes: 'bg-yellow-500/20 border-yellow-400/35 text-yellow-300' },
  oracolo: { emoji: '🔮', label: 'Oracolo', classes: 'bg-purple-500/20 border-purple-400/35 text-purple-300' },
}

export default function OracoloRevealScreen() {
  const reduceMotion = useReducedMotion()
  const players = useGameStore(s => s.players)
  const eliminatedThisTurno = useGameStore(s => s.eliminatedThisTurno)
  const oracoloReveal = useGameStore(s => s.oracoloReveal)
  const stageOracoloReveal = useGameStore(s => s.stageOracoloReveal)
  const oracoloPendingRevealId = useGameStore(s => s.oracoloPendingRevealId)
  const privacyEpoch = useGameStore(s => s.privacyEpoch)

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [revealUnlocked, setRevealUnlocked] = useState(false)

  const targets = players.filter(p => !p.eliminated)
  const selectedPlayer = selectedId ? players.find(p => p.id === selectedId) : null
  const revealedPlayer = oracoloPendingRevealId
    ? players.find(p => p.id === oracoloPendingRevealId) ?? null
    : null

  useEffect(() => {
    setRevealUnlocked(false)
  }, [privacyEpoch])

  const handleConfirm = () => {
    if (selectedId) {
      stageOracoloReveal(selectedId)
      setSelectedId(null)
      setRevealUnlocked(true)
    }
  }

  if (revealedPlayer && !revealUnlocked) {
    return (
      <div className="flex flex-col items-center justify-center flex-1 px-5 py-8 gap-6">
        <div className="flex flex-col items-center gap-3">
          <div className="text-6xl">🔒</div>
          <p className="text-slate-400 text-sm">Rivelazione pronta per</p>
          <h2 className="text-3xl font-black text-white text-center">{revealedPlayer.name}</h2>
          <p className="text-slate-400 text-center text-sm max-w-xs">
            Tocca solo quando tutti sono pronti a vedere il ruolo.
          </p>
        </div>
        <motion.button
          onClick={() => setRevealUnlocked(true)}
          className="w-full max-w-xs bg-teal-500 hover:bg-teal-400 active:bg-teal-600 text-black font-bold py-5 rounded-2xl text-lg transition-colors shadow-[0_8px_32px_rgba(20,184,166,0.3)]"
          {...springTap}
        >
          Rivela ruolo
        </motion.button>
      </div>
    )
  }

  if (revealedPlayer && revealUnlocked) {
    const badge = revealedPlayer.specialRole ? SPECIAL_ROLE_BADGES[revealedPlayer.specialRole] : null
    const isCamaleonte = revealedPlayer.role === 'camaleonte'
    const isTalpa = revealedPlayer.role === 'talpa'

    return (
      <div className="flex flex-col items-center justify-center flex-1 px-5 py-8 gap-6">
        {!reduceMotion && (
          <motion.div
            className="absolute inset-0 bg-teal-300 pointer-events-none z-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.15, 0] }}
            transition={{ duration: 0.6 }}
          />
        )}

        {/* The same jungle card as the distribution and the result */}
        <motion.section
          aria-label="Ruolo svelato dall'Oracolo"
          className="jungle-card w-full max-w-xs rounded-3xl px-6 pt-10 pb-6 text-center z-10"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 20 }}
        >
          <MiniBunting className="h-12 opacity-45" />
          <div className="relative">
            <p className="font-marker text-teal-200 text-[15px] leading-tight">🔮 L'Oracolo rivela</p>
            <motion.h2
              className="font-brand uppercase text-white text-[clamp(26px,9vw,36px)] leading-[1.05] mt-2 [text-wrap:balance] [overflow-wrap:anywhere] [text-shadow:0_2px_12px_rgba(0,0,0,0.45)]"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              {revealedPlayer.name}
            </motion.h2>
            <motion.div
              className="text-5xl mt-4 mb-3"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', delay: 0.4, stiffness: 300, damping: 15 }}
            >
              {isCamaleonte ? <img src={camaleonteMascotte} alt="Il Camaleonte" width={357} height={270} className="h-14 w-auto mx-auto drop-shadow-[0_6px_10px_rgba(0,0,0,0.4)]" /> : isTalpa ? <img src={talpaMascotte} alt="La Talpa" width={427} height={270} className="h-12 w-auto mx-auto drop-shadow-[0_6px_10px_rgba(0,0,0,0.4)]" /> : <RoleAvatar role="civile" ring={2} className="mx-auto h-14 w-14" />}
            </motion.div>
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <RoleTag role={revealedPlayer.role} size="lg" />
              {badge && (
                <span className={`inline-block rounded-full border text-sm font-bold px-3 py-1 ${badge.classes}`}>
                  {badge.emoji} {badge.label}
                </span>
              )}
            </div>
          </div>
        </motion.section>

        <motion.button
          onClick={() => oracoloReveal(revealedPlayer.id)}
          className="w-full max-w-xs glass-button font-bold py-5 rounded-2xl text-lg relative z-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          {...springTap}
          transition={{ ...springTap.transition, delay: 0.6 }}
        >
          Continua →
        </motion.button>
      </div>
    )
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 px-5 py-6 gap-4 overflow-y-auto">
      <section className="jungle-card shrink-0 rounded-2xl px-4 pt-5 pb-3 text-center">
        <MiniBunting className="h-10 opacity-40" />
        <div className="relative">
          <span className="block text-4xl leading-none" aria-hidden="true">🔮</span>
          <h2 className="mt-2 font-brand uppercase text-white text-[clamp(20px,6.2vw,26px)] leading-none [text-shadow:0_2px_12px_rgba(0,0,0,0.45)]">
            L'Oracolo rivela!
          </h2>
          <p className="mt-1.5 text-sm text-teal-50/85">
            {eliminatedThisTurno?.name} può svelare il ruolo di un giocatore
          </p>
        </div>
      </section>

      <div className="flex flex-col gap-2">
        {targets.map((player, i) => {
          const originalIndex = players.indexOf(player)
          return (
            <motion.button
              key={player.id}
              onClick={() => setSelectedId(player.id)}
              className="flex items-center gap-3 glass rounded-2xl px-4 py-3 hover:bg-teal-400/10 transition-colors border border-transparent hover:border-teal-300/25"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              {...springTap}
              transition={{ ...springTap.transition, delay: i * 0.05 }}
            >
              <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${AVATAR_COLORS[originalIndex % AVATAR_COLORS.length]} flex items-center justify-center text-sm font-bold text-white shrink-0`}>
                {originalIndex + 1}
              </div>
              <span className="text-white font-medium">{player.name}</span>
            </motion.button>
          )
        })}
      </div>

      <ConfirmDialog
        open={selectedId !== null}
        title="Conferma rivelazione"
        description={`Vuoi svelare il ruolo di ${selectedPlayer?.name}? Questa scelta è definitiva.`}
        confirmLabel="Rivela"
        onConfirm={handleConfirm}
        onCancel={() => setSelectedId(null)}
      />
    </div>
  )
}
