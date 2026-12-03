import { useState, useRef, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useGameStore } from '../store/gameStore'
import { rememberLastGroup } from '../store/gamePersistence'
import type { GameConfig, GameDuration } from '../store/types'
import BackButton from '../components/BackButton'
import SpecialRolesOverlay from '../components/SpecialRolesOverlay'
import CategoriesOverlay, { type CategoryOption } from '../components/CategoriesOverlay'
import { springTap } from '../constants/animations'
import { MAX_PLAYERS, MIN_PLAYERS, MAX_CAMALEONTE, MAX_TALPE, MAX_PLAYER_NAME_LENGTH, SUGGESTED_ROLES } from '../constants/gameConfig'
import { getSuggestedGameDuration, getTotalManche, resolveGameDuration } from '../utils/gameDuration'
import { wordPairs } from '../data/wordPairs'
import { WORD_CATEGORY_INFO } from '../data/wordCategories'
import { getExcludedCategories, getWordCategories, isPairAllowed } from '../utils/pickWordPair'

const DURATION_OPTIONS: { value: GameDuration; valueLabel: string; unitLabel: string }[] = [
  { value: 1, valueLabel: '1', unitLabel: 'giro' },
  { value: 2, valueLabel: '2', unitLabel: 'giri' },
  { value: 3, valueLabel: '3', unitLabel: 'giri' },
  { value: 'unlimited', valueLabel: '∞', unitLabel: 'senza limite' },
]

const FAMILY_EXCLUDED_COUNT = wordPairs.filter(pair => pair.notForFamily === true).length
const WORD_CATEGORIES = getWordCategories(wordPairs, WORD_CATEGORY_INFO.map(category => category.name))
const CATEGORY_INFO = new Map(WORD_CATEGORY_INFO.map(category => [category.name, category]))

interface Slot { id: number; name: string }

/**
 * Setup reopens on the group that played last (same session or a previous one):
 * names, roles, special roles, duration and Family mode. Choices that differ from the
 * suggestions stay marked as manual, so the auto-suggest effects keep them.
 */
function getInitialSetup(playerNames: string[], config: GameConfig) {
  const names = playerNames
    .map(name => name.trim().slice(0, MAX_PLAYER_NAME_LENGTH))
    .filter(name => name.length > 0)
    .slice(0, MAX_PLAYERS)
  const hasGroup = names.length >= MIN_PLAYERS
  const suggestion = SUGGESTED_ROLES[names.length]

  return {
    slots: (hasGroup ? names : ['', '', '']).map((name, id) => ({ id, name })),
    rolesManualOverride: hasGroup && suggestion != null
      && (config.camaleonteCount !== suggestion[0] || config.talpaCount !== suggestion[1]),
    durationManualOverride: hasGroup && config.duration !== getSuggestedGameDuration(names.length),
    specialRoles: hasGroup ? config.specialRoles ?? {} : {},
  }
}

export default function SetupScreen() {
  const config = useGameStore(s => s.config)
  const setPlayerNames = useGameStore(s => s.setPlayerNames)
  const setConfig = useGameStore(s => s.setConfig)
  const startGame = useGameStore(s => s.startGame)
  const goTo = useGameStore(s => s.goTo)

  const [initial] = useState(() => {
    const { playerNames, config: storedConfig } = useGameStore.getState()
    return getInitialSetup(playerNames, storedConfig)
  })
  const nextSlotId = useRef(initial.slots.length)
  const [slots, setSlots] = useState<Slot[]>(initial.slots)
  const [camaleonteCount, setCamaleonteCount] = useState(config.camaleonteCount)
  const [talpaCount, setTalpaCount] = useState(config.talpaCount)
  const [rolesManualOverride, setRolesManualOverride] = useState(initial.rolesManualOverride)
  const [duration, setDuration] = useState<GameDuration>(config.duration)
  const [durationManualOverride, setDurationManualOverride] = useState(initial.durationManualOverride)

  const inputRefs = useRef<(HTMLInputElement | null)[]>([])
  const pendingFocus = useRef<number | null>(null)
  const ctaInputRef = useRef<HTMLInputElement | null>(null)
  const [ctaValue, setCtaValue] = useState('')
  const [ctaError, setCtaError] = useState('')
  const [buffoneEnabled, setBuffoneEnabled] = useState(initial.specialRoles.buffone === true)
  const [eternoEnabled, setEternoEnabled] = useState(initial.specialRoles.eterno === true)
  const [duellantiEnabled, setDuellantiEnabled] = useState(initial.specialRoles.duellanti === true)
  const [romeoGiuliettaEnabled, setRomeoGiuliettaEnabled] = useState(initial.specialRoles.romeoGiulietta === true)
  const [riccioEnabled, setRiccioEnabled] = useState(initial.specialRoles.riccio === true)
  const [oracoloEnabled, setOracoloEnabled] = useState(initial.specialRoles.oracolo === true)
  const [showSpecialRoles, setShowSpecialRoles] = useState(false)
  // A household choice rather than a group one: kept even when the names change.
  const [familyMode, setFamilyMode] = useState(config.familyMode === true)
  // Same for the word categories. Only the excluded ones are kept, so a category
  // added in a later version starts on.
  const [excludedCategories, setExcludedCategories] = useState(() => getExcludedCategories(config))
  const [showCategories, setShowCategories] = useState(false)

  // Auto-focus new field after adding
  useEffect(() => {
    if (pendingFocus.current !== null) {
      inputRefs.current[pendingFocus.current]?.focus()
      pendingFocus.current = null
    }
  }, [slots.length])

  const names = slots.map(s => s.name)
  const validNames = names.filter(n => n.trim().length > 0)

  // Auto-suggest roles based on player count (unless manually overridden)
  useEffect(() => {
    if (rolesManualOverride) return
    const count = validNames.length
    const suggestion = SUGGESTED_ROLES[count]
    if (suggestion) {
      setCamaleonteCount(suggestion[0])
      setTalpaCount(suggestion[1])
    }
  }, [validNames.length, rolesManualOverride])

  // Auto-suggest session duration until the user explicitly overrides it.
  useEffect(() => {
    if (validNames.length < 3) return
    setDuration(current => resolveGameDuration(current, durationManualOverride, validNames.length))
  }, [validNames.length, durationManualOverride])

  // Clamp role counts when players are removed
  useEffect(() => {
    const maxTotal = Math.max(0, validNames.length - 2)
    const clampedCam = Math.min(camaleonteCount, MAX_CAMALEONTE, Math.max(0, maxTotal - talpaCount))
    const clampedTalpa = Math.min(talpaCount, MAX_TALPE, Math.max(0, maxTotal - clampedCam))
    if (clampedCam !== camaleonteCount) setCamaleonteCount(clampedCam)
    if (clampedTalpa !== talpaCount) setTalpaCount(clampedTalpa)
  }, [validNames.length, camaleonteCount, talpaCount])

  // Auto-disable buffone if not enough players
  useEffect(() => {
    if (validNames.length < 5) setBuffoneEnabled(false)
  }, [validNames.length])

  // Auto-disable Romeo & Giulietta if not enough players
  useEffect(() => {
    if (validNames.length < 5) setRomeoGiuliettaEnabled(false)
  }, [validNames.length])

  // Auto-disable Eterno if not enough players: with 3 there is a single elimination.
  useEffect(() => {
    if (validNames.length < 4) setEternoEnabled(false)
  }, [validNames.length])

  // Auto-disable Duellanti if not enough players
  useEffect(() => {
    if (validNames.length < 4) setDuellantiEnabled(false)
  }, [validNames.length])

  // Auto-disable Riccio if not enough players
  useEffect(() => {
    if (validNames.length < 5) setRiccioEnabled(false)
  }, [validNames.length])

  // Auto-disable Oracolo if not enough players
  useEffect(() => {
    if (validNames.length < 4) setOracoloEnabled(false)
  }, [validNames.length])

  const specialRoleSlotsUsed = useMemo(() => {
    let slots = 0
    if (buffoneEnabled && validNames.length >= 5) slots += 1
    if (eternoEnabled && validNames.length >= 4) slots += 1
    if (duellantiEnabled && validNames.length >= 4) slots += 2
    if (romeoGiuliettaEnabled && validNames.length >= 5) slots += 2
    if (riccioEnabled && validNames.length >= 5) slots += 1
    if (oracoloEnabled && validNames.length >= 4) slots += 1
    return slots
  }, [buffoneEnabled, eternoEnabled, duellantiEnabled, romeoGiuliettaEnabled, riccioEnabled, oracoloEnabled, validNames.length])

  const slotsRemaining = validNames.length - specialRoleSlotsUsed

  // Auto-disable special roles if they exceed available player slots
  useEffect(() => {
    if (specialRoleSlotsUsed <= validNames.length) return
    // Disable roles in reverse priority order (last in list first) until we fit
    const rolesByPriority: { enabled: boolean; cost: number; disable: () => void }[] = [
      { enabled: oracoloEnabled, cost: 1, disable: () => setOracoloEnabled(false) },
      { enabled: riccioEnabled, cost: 1, disable: () => setRiccioEnabled(false) },
      { enabled: romeoGiuliettaEnabled, cost: 2, disable: () => setRomeoGiuliettaEnabled(false) },
      { enabled: duellantiEnabled, cost: 2, disable: () => setDuellantiEnabled(false) },
      { enabled: eternoEnabled, cost: 1, disable: () => setEternoEnabled(false) },
      { enabled: buffoneEnabled, cost: 1, disable: () => setBuffoneEnabled(false) },
    ]
    let excess = specialRoleSlotsUsed - validNames.length
    for (const role of rolesByPriority) {
      if (excess <= 0) break
      if (role.enabled) {
        role.disable()
        excess -= role.cost
      }
    }
  }, [validNames.length, specialRoleSlotsUsed])

  const handleCamaleonteChange = (v: number) => {
    setRolesManualOverride(true)
    setCamaleonteCount(v)
  }

  const handleTalpaChange = (v: number) => {
    setRolesManualOverride(true)
    setTalpaCount(v)
  }

  const handleDurationChange = (value: GameDuration) => {
    setDurationManualOverride(true)
    setDuration(value)
  }

  // Dynamic max: always guarantee at least 2 civilians
  const maxTotalImpostors = Math.max(0, validNames.length - 2)
  const effectiveMaxCamaleonte = Math.min(MAX_CAMALEONTE, Math.max(0, maxTotalImpostors - talpaCount))
  const effectiveMaxTalpa = Math.min(MAX_TALPE, Math.max(0, maxTotalImpostors - camaleonteCount))

  const suggestion = SUGGESTED_ROLES[validNames.length]
  const isCustomRoles = rolesManualOverride && suggestion != null &&
    (camaleonteCount !== suggestion[0] || talpaCount !== suggestion[1])
  const suggestedDuration = validNames.length >= 3
    ? getSuggestedGameDuration(validNames.length)
    : null
  const totalManche = validNames.length >= 3
    ? getTotalManche(validNames.length, duration)
    : null

  const impostorCount = camaleonteCount + talpaCount
  const civilianCount = Math.max(0, validNames.length - impostorCount)
  const hasDuplicates = new Set(validNames.map(n => n.trim().toLowerCase())).size < validNames.length

  // Track which slot indices have duplicate names
  const duplicateIndices = new Set<number>()
  if (hasDuplicates) {
    const seen = new Map<string, number>()
    slots.forEach((slot, i) => {
      const key = slot.name.trim().toLowerCase()
      if (key.length === 0) return
      if (seen.has(key)) {
        duplicateIndices.add(seen.get(key)!)
        duplicateIndices.add(i)
      } else {
        seen.set(key, i)
      }
    })
  }
  // Once enough players have been entered, make incomplete extra slots explicit.
  // Initial blank fields stay neutral while fewer than 3 names are available.
  const emptySlotCount = slots.filter(slot => slot.name.trim().length === 0).length
  const hasEmptySlots = emptySlotCount > 0
  const showEmptySlotErrors = validNames.length >= 3 && hasEmptySlots

  // The deck this setup would play: categories turned on, Family mode and, with
  // more than one Talpa, only sets with a third word.
  const deck = useMemo(() => {
    const filter = { needsTriple: talpaCount > 1, familyMode, excludedCategories: [] }
    const counts = new Map<string, number>()
    let uncategorized = 0
    for (const pair of wordPairs) {
      if (!isPairAllowed(pair, filter)) continue
      if (pair.category) counts.set(pair.category, (counts.get(pair.category) ?? 0) + 1)
      else uncategorized += 1
    }
    const enabledNames = WORD_CATEGORIES.filter(name => !excludedCategories.includes(name))
    const size = enabledNames.reduce((sum, name) => sum + (counts.get(name) ?? 0), uncategorized)
    const options: CategoryOption[] = WORD_CATEGORIES.map(name => {
      const count = counts.get(name) ?? 0
      const enabled = enabledNames.includes(name)
      let lockedReason: string | null = null
      if (enabled && enabledNames.length === 1) lockedReason = 'Serve almeno una categoria accesa.'
      else if (enabled && size > 0 && size === count) lockedReason = `Senza ${name} non resterebbero parole per questa partita.`
      const info = CATEGORY_INFO.get(name)
      return { name, description: info?.description ?? null, image: info?.image ?? null, count, enabled, lockedReason }
    })
    return { size, options, enabledNames }
  }, [talpaCount, familyMode, excludedCategories])
  const disabledCategoryNames = WORD_CATEGORIES.filter(name => !deck.enabledNames.includes(name))

  const toggleCategory = (name: string) => {
    setExcludedCategories(current => current.includes(name)
      ? current.filter(category => category !== name)
      : [...current, name])
  }

  const canStart =
    validNames.length >= 3 &&
    impostorCount >= 1 &&
    impostorCount < validNames.length - 1 &&
    !hasDuplicates &&
    !hasEmptySlots &&
    deck.size > 0

  const addPlayer = () => {
    if (slots.length < MAX_PLAYERS) setSlots([...slots, { id: nextSlotId.current++, name: '' }])
  }

  const removePlayer = (i: number) => {
    if (slots.length <= 3) return
    setSlots(slots.filter((_, idx) => idx !== i))
  }

  const updateName = (i: number, value: string) => {
    const next = [...slots]
    next[i] = { ...next[i], name: value }
    setSlots(next)
  }

  const handleKeyDown = (i: number, e: React.KeyboardEvent) => {
    if (e.key !== 'Enter') return
    e.preventDefault()
    if (i === slots.length - 1) {
      if (slots.length < MAX_PLAYERS) {
        pendingFocus.current = i + 1
        addPlayer()
      }
    } else {
      inputRefs.current[i + 1]?.focus()
    }
  }

  const handleCtaKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'Enter') return
    e.preventDefault()
    const trimmed = ctaValue.trim()
    if (!trimmed) return
    if (slots.length >= MAX_PLAYERS) return
    // Check duplicate
    const isDuplicate = slots.some(s => s.name.trim().toLowerCase() === trimmed.toLowerCase())
    if (isDuplicate) {
      setCtaError('Nome già inserito')
      return
    }
    setCtaError('')
    // Fill first empty slot if one exists, otherwise add a new one
    const emptyIndex = slots.findIndex(s => s.name.trim().length === 0)
    if (emptyIndex !== -1) {
      const next = [...slots]
      next[emptyIndex] = { ...next[emptyIndex], name: trimmed }
      setSlots(next)
    } else {
      setSlots([...slots, { id: nextSlotId.current++, name: trimmed }])
    }
    setCtaValue('')
    // Re-focus CTA input – mobile browsers auto-advance to next input on Enter
    requestAnimationFrame(() => ctaInputRef.current?.focus())
  }

  const handleStart = () => {
    const filtered = names.filter(n => n.trim().length > 0)
    const nextConfig: GameConfig = { camaleonteCount, talpaCount, duration, specialRoles: { buffone: buffoneEnabled && filtered.length >= 5, eterno: eternoEnabled && filtered.length >= 4, duellanti: duellantiEnabled && filtered.length >= 4, romeoGiulietta: romeoGiuliettaEnabled && filtered.length >= 5, riccio: riccioEnabled && filtered.length >= 5, oracolo: oracoloEnabled && filtered.length >= 4 }, familyMode, excludedCategories }
    setPlayerNames(filtered)
    setConfig(nextConfig)
    rememberLastGroup(filtered, nextConfig)
    startGame()
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 px-4 py-3 gap-3 overflow-y-auto">
      <div className="flex items-center gap-3">
        <BackButton onClick={() => goTo('home')} />
        <h2 className="text-xl font-bold text-white">Nuova partita</h2>
      </div>

      {/* CTA Input */}
      <div>
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-teal-400 text-lg font-bold pointer-events-none">+</span>
          <input
            ref={ctaInputRef}
            type="text"
            value={ctaValue}
            onChange={e => { setCtaValue(e.target.value); setCtaError('') }}
            onKeyDown={handleCtaKeyDown}
            enterKeyHint="send"
            placeholder="Aggiungi giocatore..."
            aria-label="Aggiungi giocatore"
            disabled={slots.length >= MAX_PLAYERS}
            className="w-full rounded-2xl pl-10 pr-12 py-3 text-base bg-teal-500/8 border-2 border-teal-400/45 text-white placeholder-slate-500 focus:outline-none focus:border-teal-400/70 focus:shadow-[0_0_30px_rgba(20,184,166,0.12)] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            style={{ userSelect: 'text', touchAction: 'auto' }}
            maxLength={MAX_PLAYER_NAME_LENGTH}
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600 text-[10px] border border-white/10 rounded px-1.5 py-0.5 font-mono pointer-events-none">⏎</span>
        </div>
        {ctaError && (
          <p className="text-rose-400 text-xs mt-1 ml-1">{ctaError}</p>
        )}
      </div>

      {/* Player names */}
      <div>
        <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
          Giocatori ({validNames.length})
        </h3>
        <div className="grid grid-cols-3 gap-2">
          <AnimatePresence initial={false}>
            {slots.map((slot, i) => (
              <motion.div
                key={slot.id}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                className="relative"
              >
                <div className="relative">
                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-teal-400 text-xs font-bold pointer-events-none z-10">
                    {i + 1}.
                  </span>
                  {slots.length > 3 && (
                    <button
                      onClick={() => removePlayer(i)}
                      className="absolute right-0 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-400 text-sm z-10 w-9 h-9 flex items-center justify-center rounded-lg"
                      aria-label={`Rimuovi ${slot.name.trim() || `giocatore ${i + 1}`}`}
                    >
                      ✕
                    </button>
                  )}
                  <input
                    ref={el => { inputRefs.current[i] = el }}
                    type="text"
                    value={slot.name}
                    onChange={e => updateName(i, e.target.value)}
                    onKeyDown={e => handleKeyDown(i, e)}
                    placeholder={`Gioc. ${i + 1}`}
                    aria-label={`Nome giocatore ${i + 1}`}
                    aria-invalid={duplicateIndices.has(i) || (showEmptySlotErrors && slot.name.trim().length === 0)}
                    className={`w-full glass-input rounded-lg pl-6 ${slots.length > 3 ? 'pr-8' : 'pr-2.5'} py-2 text-sm ${duplicateIndices.has(i) || (showEmptySlotErrors && slot.name.trim().length === 0) ? 'border-rose-500/60' : ''}`}
                    style={{ userSelect: 'text', touchAction: 'auto' }}
                    maxLength={MAX_PLAYER_NAME_LENGTH}
                  />
                </div>
                {duplicateIndices.has(i) && (
                  <p className="text-rose-400 text-[11px] mt-0.5 ml-1">Duplicato</p>
                )}
                {showEmptySlotErrors && slot.name.trim().length === 0 && (
                  <p className="text-rose-400 text-[11px] mt-0.5 ml-1">Nome mancante</p>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* Game duration */}
      <div>
        <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
          Durata partita
        </h3>
        <div className="glass rounded-2xl p-1 flex gap-1">
          {DURATION_OPTIONS.map(option => {
            const selected = duration === option.value
            const recommended = suggestedDuration === option.value
            return (
              <motion.button
                key={String(option.value)}
                type="button"
                aria-label={option.value === 'unlimited' ? 'Senza limite' : `${option.value} ${option.value === 1 ? 'giro' : 'giri'}`}
                aria-pressed={selected}
                onClick={() => handleDurationChange(option.value)}
                className={`relative min-w-0 flex-1 rounded-xl py-2.5 px-1 flex flex-col items-center justify-center transition-colors ${
                  selected
                    ? 'bg-teal-500/18 text-white border border-teal-400/35 shadow-[0_4px_18px_rgba(20,184,166,0.12)]'
                    : 'text-slate-400 border border-transparent hover:bg-white/[0.04] hover:text-slate-300'
                }`}
                {...springTap}
              >
                <span className={`font-black leading-none ${option.value === 'unlimited' ? 'text-2xl' : 'text-lg'}`}>
                  {option.valueLabel}
                </span>
                <span className="text-[11px] leading-none mt-1 whitespace-nowrap">
                  {option.unitLabel}
                </span>
                {recommended && (
                  <span className="pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full border border-teal-300/25 bg-slate-900/95 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-[0.08em] leading-none text-teal-300 shadow-[0_3px_10px_rgba(0,0,0,0.35)] backdrop-blur-sm">
                    Consigliato
                  </span>
                )}
              </motion.button>
            )
          })}
        </div>
        <p className="mt-2.5 text-teal-300 text-xs font-semibold">
          {duration === 'unlimited'
            ? 'Partita senza limite'
            : validNames.length >= 3
              ? `${duration} ${duration === 1 ? 'giro' : 'giri'} · ${totalManche} manche`
              : `${duration} ${duration === 1 ? 'giro' : 'giri'}`}
        </p>
      </div>

      {/* Role counts */}
      <div>
        <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
          Ruoli
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <RoleCounter
            label="Il Camaleonte"
            description={"Non ha nessuna parola.\nDeve bluffare e indovinarla!"}
            value={camaleonteCount}
            min={0}
            max={effectiveMaxCamaleonte}
            color="teal"
            onChange={handleCamaleonteChange}
          />
          <RoleCounter
            label="La Talpa"
            description={"Ha una parola diversa...\nMa non lo sa!"}
            value={talpaCount}
            min={0}
            max={effectiveMaxTalpa}
            color="orange"
            onChange={handleTalpaChange}
          />
        </div>

        {isCustomRoles && (
          <p className="text-amber-400/80 text-xs mt-2">
            ⚠️ I valori predefiniti sono quelli consigliati per un gioco bilanciato. Modificarli potrebbe sbilanciare la partita.
          </p>
        )}

        {/* Validation errors */}
        {validNames.length < 3 && (
          <p className="text-rose-400 text-xs mt-2">Servono almeno 3 giocatori</p>
        )}
        {validNames.length >= 3 && impostorCount === 0 && (
          <p className="text-rose-400 text-xs mt-2">Aggiungi almeno 1 impostore</p>
        )}
        {hasDuplicates && (
          <p className="text-rose-400 text-xs mt-2">Ci sono nomi duplicati</p>
        )}
        {showEmptySlotErrors && (
          <p className="text-rose-400 text-xs mt-2">
            {emptySlotCount === 1 ? 'Completa o rimuovi il nome mancante' : 'Completa o rimuovi i nomi mancanti'}
          </p>
        )}

        {/* Info box */}
        {validNames.length >= 3 && impostorCount >= 1 && (
          <div className="glass rounded-2xl px-4 py-2 mt-2">
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
              <span className="text-indigo-400">{civilianCount} Civili</span>
              {camaleonteCount > 0 && (
                <>
                  <span className="text-slate-600">·</span>
                  <span className="text-teal-400">{camaleonteCount} Camaleont{camaleonteCount === 1 ? 'e' : 'i'}</span>
                </>
              )}
              {talpaCount > 0 && (
                <>
                  <span className="text-slate-600">·</span>
                  <span className="text-orange-500">{talpaCount} Talp{talpaCount === 1 ? 'a' : 'e'}</span>
                </>
              )}
            </div>
          </div>
        )}

        {/* Special roles button */}
        <div className="glass rounded-2xl overflow-hidden mt-3">
          <motion.button
            onClick={() => setShowSpecialRoles(true)}
            className="w-full px-4 py-3 flex items-center justify-between"
            {...springTap}
          >
            <div className="flex items-center gap-3">
              <span className="text-lg">⭐</span>
              <div className="text-left">
                <p className="text-white text-sm font-semibold">Ruoli speciali</p>
                {(() => {
                  const active = [oracoloEnabled && validNames.length >= 4, riccioEnabled && validNames.length >= 5, duellantiEnabled, buffoneEnabled && validNames.length >= 5, eternoEnabled && validNames.length >= 4, romeoGiuliettaEnabled && validNames.length >= 5].filter(Boolean).length
                  return active > 0
                    ? <p className="text-teal-400 text-xs">{active} attiv{active === 1 ? 'o' : 'i'}</p>
                    : <p className="text-slate-400 text-xs">Nessuno attivo</p>
                })()}
              </div>
            </div>
            <span className="text-slate-500 text-sm">›</span>
          </motion.button>
          {(oracoloEnabled && validNames.length >= 4 || riccioEnabled && validNames.length >= 5 || duellantiEnabled || buffoneEnabled && validNames.length >= 5 || eternoEnabled && validNames.length >= 4 || romeoGiuliettaEnabled && validNames.length >= 5) && (
            <div className="flex flex-wrap gap-1.5 px-4 pb-3">
              {oracoloEnabled && validNames.length >= 4 && (
                <span className="inline-block rounded-full bg-purple-900/20 border border-purple-700/30 text-purple-400 text-xs font-bold px-2.5 py-0.5">
                  🔮 Oracolo
                </span>
              )}
              {riccioEnabled && validNames.length >= 5 && (
                <span className="inline-block rounded-full bg-yellow-500/20 border border-yellow-400/30 text-yellow-400 text-xs font-bold px-2.5 py-0.5">
                  🦔 Riccio
                </span>
              )}
              {duellantiEnabled && (
                <span className="inline-block rounded-full bg-blue-900/20 border border-blue-700/30 text-blue-400 text-xs font-bold px-2.5 py-0.5">
                  ⚔️ Duellanti
                </span>
              )}
              {buffoneEnabled && validNames.length >= 5 && (
                <span className="inline-block rounded-full bg-red-500/20 border border-red-400/30 text-red-400 text-xs font-bold px-2.5 py-0.5">
                  🃏 Buffone
                </span>
              )}
              {eternoEnabled && validNames.length >= 4 && (
                <span className="inline-block rounded-full bg-cyan-500/20 border border-cyan-400/30 text-cyan-400 text-xs font-bold px-2.5 py-0.5">
                  🎐 L'Eterno
                </span>
              )}
              {romeoGiuliettaEnabled && validNames.length >= 5 && (
                <span className="inline-block rounded-full bg-rose-400/20 border border-rose-300/30 text-rose-300 text-xs font-bold px-2.5 py-0.5">
                  💕 Romeo e Giulietta
                </span>
              )}
            </div>
          )}
        </div>

        {/* Word categories and Family mode: what the deck draws from. */}
        <div className="glass rounded-2xl overflow-hidden mt-3">
          <motion.button
            type="button"
            onClick={() => setShowCategories(true)}
            className="w-full px-4 py-3 flex items-center justify-between gap-3"
            {...springTap}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-lg" aria-hidden="true">🗂️</span>
              <div className="text-left min-w-0">
                <p className="text-white text-sm font-semibold">Categorie</p>
                {disabledCategoryNames.length === 0
                  ? <p className="text-slate-400 text-xs">Tutte e {WORD_CATEGORIES.length} accese</p>
                  : <p className="text-teal-400 text-xs truncate">
                      {deck.enabledNames.length} di {WORD_CATEGORIES.length}
                      {disabledCategoryNames.length <= 2
                        ? ` · ${disabledCategoryNames.length === 1 ? 'esclusa' : 'escluse'} ${disabledCategoryNames.join(' e ')}`
                        : ' accese'}
                    </p>}
              </div>
            </div>
            <span className="text-slate-500 text-sm" aria-hidden="true">›</span>
          </motion.button>
          {familyMode && (
            <div className="flex flex-wrap gap-1.5 px-4 pb-3">
              <span className="inline-block rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-300 text-xs font-bold px-2.5 py-0.5">
                👪 Modalità Famiglia
              </span>
            </div>
          )}
        </div>
        {deck.size === 0 && (
          <p className="text-rose-400 text-xs mt-2">Nessuna parola disponibile con queste categorie: accendine altre</p>
        )}
      </div>

      <motion.button
        onClick={handleStart}
        disabled={!canStart}
        className={`w-full py-4 rounded-2xl font-bold text-lg transition-all mt-auto ${
          canStart
            ? 'glass-button'
            : 'bg-white/5 text-slate-500 cursor-not-allowed border border-white/5'
        }`}
        whileHover={canStart ? springTap.whileHover : {}}
        whileTap={canStart ? springTap.whileTap : {}}
        transition={springTap.transition}
      >
        Inizia partita
      </motion.button>

      <AnimatePresence>
        {showSpecialRoles && (
          <SpecialRolesOverlay
            roles={[
              {
                id: 'oracolo',
                label: 'L\'Oracolo',
                emoji: '🔮',
                description: 'Se eliminato, svela il ruolo di un giocatore a scelta.',
                bgBase: 'bg-purple-900/10',
                bgActive: 'bg-purple-900/25',
                borderBase: 'border-purple-700/20',
                borderActive: 'border-purple-700/50',
                toggleColor: 'bg-purple-800',
                enabled: oracoloEnabled,
                minPlayers: 4,
                slotCost: 1,
              },
              {
                id: 'riccio',
                label: 'Il Riccio',
                emoji: '🦔',
                description: 'Se eliminato, trascina con sé un altro giocatore.',
                bgBase: 'bg-yellow-500/10',
                bgActive: 'bg-yellow-500/25',
                borderBase: 'border-yellow-400/20',
                borderActive: 'border-yellow-400/50',
                toggleColor: 'bg-yellow-500',
                enabled: riccioEnabled,
                minPlayers: 5,
                slotCost: 1,
              },
              {
                id: 'duellanti',
                label: 'I Duellanti',
                emoji: '⚔️',
                description: 'Due nemici: il primo eliminato cede 1 punto all\'altro.',
                bgBase: 'bg-blue-900/10',
                bgActive: 'bg-blue-900/25',
                borderBase: 'border-blue-700/20',
                borderActive: 'border-blue-700/50',
                toggleColor: 'bg-blue-800',
                enabled: duellantiEnabled,
                minPlayers: 4,
                slotCost: 2,
              },
              {
                id: 'buffone',
                label: 'Il Buffone',
                emoji: '🃏',
                description: 'Civile: +2 punti se si fa eliminare al primo turno.',
                bgBase: 'bg-red-500/10',
                bgActive: 'bg-red-500/25',
                borderBase: 'border-red-400/20',
                borderActive: 'border-red-400/50',
                toggleColor: 'bg-red-500',
                enabled: buffoneEnabled,
                minPlayers: 5,
                slotCost: 1,
              },
              {
                id: 'eterno',
                label: 'L\'Eterno',
                emoji: '🎐',
                description: 'Vota anche da eliminato; in parità decide chi esce.',
                bgBase: 'bg-cyan-500/10',
                bgActive: 'bg-cyan-500/25',
                borderBase: 'border-cyan-400/20',
                borderActive: 'border-cyan-400/50',
                toggleColor: 'bg-cyan-500',
                enabled: eternoEnabled,
                minPlayers: 4,
                slotCost: 1,
              },
              {
                id: 'romeoGiulietta',
                label: 'Romeo & Giulietta',
                emoji: '💕',
                description: 'Due giocatori legati: se uno cade, cade anche l\'altro.',
                bgBase: 'bg-fuchsia-400/10',
                bgActive: 'bg-fuchsia-400/25',
                borderBase: 'border-fuchsia-300/20',
                borderActive: 'border-fuchsia-300/50',
                toggleColor: 'bg-fuchsia-400',
                enabled: romeoGiuliettaEnabled,
                minPlayers: 5,
                slotCost: 2,
              },
            ]}
            playerCount={validNames.length}
            slotsRemaining={slotsRemaining}
            onToggle={(id) => {
              const roleMap: Record<string, { enabled: boolean; set: (v: boolean | ((prev: boolean) => boolean)) => void; cost: number }> = {
                buffone: { enabled: buffoneEnabled, set: setBuffoneEnabled, cost: 1 },
                eterno: { enabled: eternoEnabled, set: setEternoEnabled, cost: 1 },
                duellanti: { enabled: duellantiEnabled, set: setDuellantiEnabled, cost: 2 },
                romeoGiulietta: { enabled: romeoGiuliettaEnabled, set: setRomeoGiuliettaEnabled, cost: 2 },
                riccio: { enabled: riccioEnabled, set: setRiccioEnabled, cost: 1 },
                oracolo: { enabled: oracoloEnabled, set: setOracoloEnabled, cost: 1 },
              }
              const role = roleMap[id]
              if (!role) return
              if (role.enabled) {
                role.set(false)
              } else if (slotsRemaining >= role.cost) {
                role.set(true)
              }
            }}
            onClose={() => setShowSpecialRoles(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showCategories && (
          <CategoriesOverlay
            categories={deck.options}
            familyMode={familyMode}
            familyExcludedCount={FAMILY_EXCLUDED_COUNT}
            onToggleFamily={() => setFamilyMode(on => !on)}
            onToggle={toggleCategory}
            onClose={() => setShowCategories(false)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

interface RoleCounterProps {
  label: string
  description: string
  value: number
  min: number
  max: number
  color: 'teal' | 'orange'
  onChange: (v: number) => void
}

function RoleCounter({ label, description, value, min, max, color, onChange }: RoleCounterProps) {
  const dotColor = color === 'teal' ? 'bg-teal-400' : 'bg-orange-600'
  // Name on top, counter below: Camaleonte and Talpa sit side by side.
  return (
    <div className="flex flex-col glass rounded-2xl px-3 py-2.5">
      <div className="flex items-center gap-2">
        <div className={`w-2.5 h-2.5 shrink-0 rounded-full ${dotColor}`} />
        <p className="text-white text-sm font-semibold">{label}</p>
      </div>
      <p className="text-slate-400 text-[11px] leading-snug mt-0.5 whitespace-pre-line">{description}</p>
      <div className="flex items-center justify-center gap-3 mt-auto pt-2">
        <button
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          aria-label={`${label}: uno in meno`}
          className={`w-9 h-9 rounded-full border border-white/10 font-bold flex items-center justify-center transition-colors ${
            value <= min ? 'bg-white/3 text-slate-600 cursor-not-allowed' : 'bg-white/5 hover:bg-white/10 text-white'
          }`}
        >
          −
        </button>
        <span className="text-white font-bold w-4 text-center" aria-live="polite">{value}</span>
        <button
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          aria-label={`${label}: uno in più`}
          className={`w-9 h-9 rounded-full border border-white/10 font-bold flex items-center justify-center transition-colors ${
            value >= max ? 'bg-white/3 text-slate-600 cursor-not-allowed' : 'bg-white/5 hover:bg-white/10 text-white'
          }`}
        >
          +
        </button>
      </div>
    </div>
  )
}
