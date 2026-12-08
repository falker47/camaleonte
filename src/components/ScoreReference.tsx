import { type ReactNode } from 'react'
import { motion } from 'framer-motion'
import talpaAvatar from '../assets/brand/talpa-avatar.webp'
import camaleonteAvatar from '../assets/brand/camaleonte-avatar.webp'
import { useDialog } from '../hooks/useDialog'

const pt = (n: number) => `${n}\u00A0pt`

const SURVIVAL_THRESHOLDS = [
  { range: '3–5', threshold: 2 },
  { range: '6–8', threshold: 3 },
  { range: '9–12', threshold: 4 },
]

const CIVILE_ROWS = [
  { scenario: 'Tutti gli impostori eliminati', points: pt(2), color: 'text-white' },
  { scenario: 'Impostori eliminati, ma Camaleonte indovina', points: pt(1), color: 'text-amber-400' },
  { scenario: 'Impostori sopravvivono', points: pt(0), color: 'text-slate-500' },
]

const CAMALEONTE_ROWS: ScoreRow[] = [
  { scenario: 'Eliminato, indovina la parola', small: pt(4), large: pt(3) },
  { scenario: 'Sopravvive fino alla soglia', small: pt(3), large: pt(4) },
  { scenario: 'Eliminato, non indovina', merged: pt(0), color: 'text-slate-500' },
]

// What the game really does (calcFinalScores): an eliminated Talpa scores the
// Civili eliminated before her, max 2, whoever wins the manche.
const TALPA_ROWS: ScoreRow[] = [
  { scenario: 'Sopravvive fino alla soglia', small: pt(3), large: pt(4) },
  { scenario: 'Eliminata', merged: `1\u00A0pt per Civile uscito prima (max 2)` },
]

// Same order and names as the Setup panel; only two roles change the points.
const SPECIAL_ROLES = [
  { name: "🔮 L'Oracolo", color: 'text-purple-400', effect: 'Se eliminato, svela il ruolo di un giocatore.' },
  { name: '🦔 Il Riccio', color: 'text-yellow-400', effect: 'Se eliminato, trascina con sé un altro giocatore.' },
  { name: '⚔️ I Duellanti', color: 'text-blue-400', effect: `Il primo eliminato cede 1\u00A0pt all'altro. Se escono nello stesso turno, nessuno perde punti.`, points: true },
  { name: '🃏 Il Buffone', color: 'text-red-400', effect: `+${pt(2)} se eliminato al 1° turno.`, points: true },
  { name: "🎐 L'Eterno", color: 'text-cyan-400', effect: 'Vota anche da eliminato; in parità decide chi esce.' },
  { name: '💕 Romeo e Giulietta', color: 'text-rose-300', effect: "Se uno cade, cade anche l'altro." },
]

type ScoreRow = {
  scenario: string
  small?: string
  large?: string
  merged?: string
  color?: string
}

function Section({ icon, title, color, description, children }: { icon: ReactNode; title: string; color: string; description?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <h3 className={`${color} font-semibold text-sm mb-2 flex items-center gap-1.5`}>{icon} {title}</h3>
      {description}
      <div className="rounded-xl overflow-hidden border border-white/10">
        {children}
      </div>
    </section>
  )
}

function ScoreTable({ columns, children }: { columns: { label: string; align?: 'left' | 'right' }[]; children: ReactNode }) {
  return (
    <table className="w-full text-xs">
      <thead>
        <tr className="bg-white/[0.07]">
          {columns.map(({ label, align = 'left' }) => (
            <th key={label} className={`text-${align} px-3 py-2 text-slate-300 font-semibold whitespace-nowrap`}>{label}</th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  )
}

function TwoColScoreRows({ rows }: { rows: ScoreRow[] }) {
  return rows.map(({ scenario, small, large, merged, color = 'text-white' }) => (
    <tr key={scenario} className="border-t border-white/5">
      <td className="px-3 py-2 text-slate-400">{scenario}</td>
      {merged !== undefined ? (
        <td className={`px-3 py-2 ${color} font-semibold text-right`} colSpan={2}>{merged}</td>
      ) : (
        <>
          <td className={`px-3 py-2 ${color} font-semibold text-right`}>{small}</td>
          <td className={`px-3 py-2 ${color} font-semibold text-right`}>{large}</td>
        </>
      )}
    </tr>
  ))
}

export default function ScoreReference({ onClose }: { onClose: () => void }) {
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
        className="relative glass-strong bg-[#191a1c] rounded-3xl w-full max-w-sm max-h-[85vh] flex flex-col overflow-hidden focus:outline-none"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
          <h2 id={titleId} className="text-white font-bold text-lg">Tabella punteggi</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full glass text-slate-400 hover:text-white flex items-center justify-center text-sm font-bold transition-colors relative before:absolute before:-inset-1.5 before:content-['']"
            aria-label="Chiudi"
          >
            ✕
          </button>
        </div>

        <div className="overflow-y-auto px-5 pb-5 flex flex-col gap-4">
          <Section
            icon="🎯"
            title="Soglia di sopravvivenza"
            color="text-teal-400"
            description={
              <p className="text-slate-400 text-xs mb-2">
                Camaleonte e Talpa giocano ognuno per sé e vincono se sono ancora in gioco quando i giocatori rimasti scendono alla soglia.
              </p>
            }
          >
            <ScoreTable columns={[{ label: 'Giocatori all\'inizio' }, { label: 'Soglia', align: 'right' }]}>
              {SURVIVAL_THRESHOLDS.map(({ range, threshold }) => (
                <tr key={range} className="border-t border-white/5">
                  <td className="px-3 py-2 text-slate-400">{range}</td>
                  <td className="px-3 py-2 text-white font-semibold text-right">{threshold} rimasti</td>
                </tr>
              ))}
            </ScoreTable>
          </Section>

          <Section icon="😇" title="Civile" color="text-indigo-400">
            <ScoreTable columns={[{ label: 'Scenario' }, { label: 'Punti', align: 'right' }]}>
              {CIVILE_ROWS.map(({ scenario, points, color }) => (
                <tr key={scenario} className="border-t border-white/5">
                  <td className="px-3 py-2 text-slate-400">{scenario}</td>
                  <td className={`px-3 py-2 ${color} font-semibold text-right`}>{points}</td>
                </tr>
              ))}
            </ScoreTable>
          </Section>

          <Section icon={<img src={camaleonteAvatar} alt="" className="inline h-4 w-4 rounded-full" />} title="Camaleonte" color="text-teal-400">
            <ScoreTable columns={[{ label: 'Scenario' }, { label: '3–4 gioc.', align: 'right' }, { label: '5+ gioc.', align: 'right' }]}>
              <TwoColScoreRows rows={CAMALEONTE_ROWS} />
            </ScoreTable>
          </Section>

          <Section icon={<img src={talpaAvatar} alt="" className="inline h-4 w-4 rounded-full" />} title="Talpa" color="text-orange-500">
            <ScoreTable columns={[{ label: 'Scenario' }, { label: '3–4 gioc.', align: 'right' }, { label: '5+ gioc.', align: 'right' }]}>
              <TwoColScoreRows rows={TALPA_ROWS} />
            </ScoreTable>
          </Section>

          <Section
            icon="⭐"
            title="Ruoli speciali"
            color="text-purple-400"
            description={<p className="text-slate-400 text-xs mb-2">Solo Duellanti e Buffone cambiano i punti.</p>}
          >
            <ScoreTable columns={[{ label: 'Ruolo' }, { label: 'Effetto' }]}>
              {SPECIAL_ROLES.map(({ name, color, effect, points }) => (
                <tr key={name} className="border-t border-white/5">
                  <td className={`px-3 py-2 ${color} font-semibold whitespace-nowrap align-top`}>{name}</td>
                  <td className={`px-3 py-2 ${points ? 'text-white' : 'text-slate-400'}`}>{effect}</td>
                </tr>
              ))}
            </ScoreTable>
          </Section>
        </div>
      </motion.div>
    </motion.div>
  )
}
