import { useState, useRef, useEffect, useLayoutEffect, useMemo, type ReactNode } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useGameStore } from '../store/gameStore'
import { rememberLastGroup } from '../store/gamePersistence'
import type { GameConfig, GameDuration } from '../store/types'
import BackButton from '../components/BackButton'
import SpecialRolesOverlay from '../components/SpecialRolesOverlay'
import CategoriesOverlay, { type CategoryOption } from '../components/CategoriesOverlay'
import { AgeChips } from '../components/AgeChips'
import { RoleAvatar } from '../components/RoleAvatar'
import Tutorial from '../components/Tutorial'
import { byHeight } from '../utils/byHeight'
import { SignIcon } from '../components/SignIcon'
import oracoloImage from '../assets/roles/oracolo.webp'
import riccioImage from '../assets/roles/riccio.webp'
import duellantiImage from '../assets/roles/duellanti.webp'
import buffoneImage from '../assets/roles/buffone.webp'
import eternoImage from '../assets/roles/eterno.webp'
import romeoGiuliettaImage from '../assets/roles/romeo-giulietta.webp'
import { springTap } from '../constants/animations'
import { MAX_PLAYERS, MAX_CAMALEONTE, MAX_TALPE, MAX_PLAYER_NAME_LENGTH, SUGGESTED_ROLES, getSuggestedCategoryHint } from '../constants/gameConfig'
import { getSuggestedGameDuration, getTotalManche, resolveGameDuration } from '../utils/gameDuration'
import { wordPairs } from '../data/wordPairs'
import { WORD_CATEGORY_INFO } from '../data/wordCategories'
import { getAgeBand, getExcludedCategories, getWordCategories, isPairAllowed } from '../utils/pickWordPair'
import { getPlayerGridLayout, getPlayerGridMinHeight, PLAYER_GRID_FULL_HEIGHT, PLAYER_GRID_GAP } from '../utils/playerGridLayout'
import { getInitialSetup } from '../utils/setupDefaults'
import { CUSTOM_CATEGORY, addCustomEntry, getActiveExclusions, toCustomWordPairs } from '../utils/customWords'

const DURATION_OPTIONS: { value: GameDuration; valueLabel: string; unitLabel: string }[] = [
  { value: 1, valueLabel: '1', unitLabel: 'giro' },
  { value: 2, valueLabel: '2', unitLabel: 'giri' },
  { value: 3, valueLabel: '3', unitLabel: 'giri' },
  { value: 'unlimited', valueLabel: '∞', unitLabel: 'senza limite' },
]

/** How many <Gap> the lobby has: they share what a full group of names leaves (gapExtra). */
const LOBBY_GAPS = 5
/** Past this the leftover stays around the player fields (tall phones, tablets). */
const MAX_GAP_EXTRA = 16

const WORD_CATEGORIES = getWordCategories(wordPairs, WORD_CATEGORY_INFO.map(category => category.name))
const CATEGORY_INFO = new Map(WORD_CATEGORY_INFO.map(category => [category.name, category]))

interface Slot { id: number; name: string }

export default function SetupScreen() {
  const config = useGameStore(s => s.config)
  const setPlayerNames = useGameStore(s => s.setPlayerNames)
  const setConfig = useGameStore(s => s.setConfig)
  const startGame = useGameStore(s => s.startGame)
  const goTo = useGameStore(s => s.goTo)
  const customWords = useGameStore(s => s.customWords)
  const setCustomWords = useGameStore(s => s.setCustomWords)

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
  const [buffoneEnabled, setBuffoneEnabled] = useState(initial.specialRoles.buffone === true)
  const [eternoEnabled, setEternoEnabled] = useState(initial.specialRoles.eterno === true)
  const [duellantiEnabled, setDuellantiEnabled] = useState(initial.specialRoles.duellanti === true)
  const [romeoGiuliettaEnabled, setRomeoGiuliettaEnabled] = useState(initial.specialRoles.romeoGiulietta === true)
  const [riccioEnabled, setRiccioEnabled] = useState(initial.specialRoles.riccio === true)
  const [oracoloEnabled, setOracoloEnabled] = useState(initial.specialRoles.oracolo === true)
  const [showSpecialRoles, setShowSpecialRoles] = useState(false)
  // A household choice rather than a group one: kept even when the names change.
  const [ageBand, setAgeBand] = useState(() => getAgeBand(config))
  // Same for the word categories. Only the excluded ones are kept, so a category
  // added in a later version starts on.
  const [excludedCategories, setExcludedCategories] = useState(() => getExcludedCategories(config))
  const [showCategories, setShowCategories] = useState(false)
  const [showTutorial, setShowTutorial] = useState(false)
  // Aiuto al Camaleonte: on for small groups until the group chooses (see getSuggestedCategoryHint).
  const [categoryHint, setCategoryHint] = useState(initial.categoryHint)
  const [categoryHintManualOverride, setCategoryHintManualOverride] = useState(initial.categoryHintManualOverride)

  // The player fields fill the space the other sections leave: measured, not guessed.
  // Part of it goes to the gaps between sections (gapExtra), so the measure adds it
  // back: the space for the players does not change when the gaps do.
  // When the screen gets shorter, the fields still hold the area at their height: what
  // then overflows the lobby is taken off, so they shrink with it.
  const lobbyRef = useRef<HTMLDivElement>(null)
  const playerAreaRef = useRef<HTMLDivElement>(null)
  const appliedGapExtra = useRef(0)
  const [playerSpace, setPlayerSpace] = useState(0)
  useLayoutEffect(() => {
    const lobby = lobbyRef.current
    const area = playerAreaRef.current
    if (!lobby || !area) return
    let measured = false
    const measure = () => {
      // The keyboard shrinks the lobby but not the stage scene, which the content keeps
      // as its min-height: the fields keep the space they had and what the keyboard
      // hides is scrolled to. Measured then, they would shrink to three small columns
      // while typing a name (and even 1px less can change the columns).
      const sceneHeight = parseFloat(getComputedStyle(lobby).getPropertyValue('--stage-scene-height')) || 0
      if (measured && lobby.clientHeight < sceneHeight - 1) return
      measured = true
      const overflow = Math.max(0, lobby.scrollHeight - Math.max(lobby.clientHeight, sceneHeight))
      // Rounded down: clientHeight rounds to the nearest pixel, and the half pixel
      // it adds made the lobby scroll by 1px when the fields filled the area exactly.
      const areaHeight = Math.floor(area.getBoundingClientRect().height)
      setPlayerSpace(Math.max(0, areaHeight - overflow) + appliedGapExtra.current * LOBBY_GAPS)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(area)
    observer.observe(lobby)
    return () => observer.disconnect()
  }, [])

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

  useEffect(() => {
    if (categoryHintManualOverride || validNames.length < 3) return
    setCategoryHint(getSuggestedCategoryHint(validNames.length))
  }, [validNames.length, categoryHintManualOverride])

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

  const handleCategoryHintChange = (on: boolean) => {
    setCategoryHintManualOverride(true)
    setCategoryHint(on)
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

  // The deck this setup would play: categories turned on, the youngest player's
  // age and, with more than one Talpa, only sets with three words for that age.
  // «Le nostre parole» counts only once it has entries.
  const activeExclusions = useMemo(
    () => getActiveExclusions(excludedCategories, WORD_CATEGORIES, customWords.length > 0),
    [excludedCategories, customWords.length],
  )
  const deck = useMemo(() => {
    const categoryNames = customWords.length > 0 ? [...WORD_CATEGORIES, CUSTOM_CATEGORY] : WORD_CATEGORIES
    const filter = { needsTriple: talpaCount > 1, ageBand, excludedCategories: [] }
    const counts = new Map<string, number>()
    let uncategorized = 0
    for (const pair of [...wordPairs, ...toCustomWordPairs(customWords)]) {
      if (!isPairAllowed(pair, filter)) continue
      if (pair.category) counts.set(pair.category, (counts.get(pair.category) ?? 0) + 1)
      else uncategorized += 1
    }
    const enabledNames = categoryNames.filter(name => !activeExclusions.includes(name))
    const size = enabledNames.reduce((sum, name) => sum + (counts.get(name) ?? 0), uncategorized)
    const options: CategoryOption[] = categoryNames.map(name => {
      const count = counts.get(name) ?? 0
      const enabled = enabledNames.includes(name)
      let lockedReason: string | null = null
      if (enabled && enabledNames.length === 1) lockedReason = 'Serve almeno una categoria attiva.'
      else if (enabled && size > 0 && size === count) lockedReason = `Senza ${name} non resterebbero parole per questa partita.`
      const info = CATEGORY_INFO.get(name)
      return { name, description: info?.description ?? null, image: info?.image ?? null, count, enabled, lockedReason }
    })
    return { size, options, enabledNames, categoryNames }
  }, [talpaCount, ageBand, activeExclusions, customWords])
  const someCategoriesOff = deck.enabledNames.length < deck.categoryNames.length

  const toggleCategory = (name: string) => {
    setExcludedCategories(activeExclusions.includes(name)
      ? activeExclusions.filter(category => category !== name)
      : [...activeExclusions, name])
  }

  /** Adds an entry to «Le nostre parole», which turns it on; returns what is wrong, if anything. */
  const addCustomWords = (words: string[]): string | null => {
    const result = addCustomEntry(customWords, words)
    if ('error' in result) return result.error
    setCustomWords(result.entries)
    setExcludedCategories(activeExclusions.filter(name => name !== CUSTOM_CATEGORY))
    return null
  }

  // Emptied, our category leaves the deck; getActiveExclusions turns the others back on if needed.
  const removeCustomWords = (index: number) => {
    setCustomWords(customWords.filter((_, i) => i !== index))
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

  // The «+ Aggiungi» tile: a new field, ready to type in.
  const addPlayerAndFocus = () => {
    if (slots.length >= MAX_PLAYERS) return
    pendingFocus.current = slots.length
    addPlayer()
  }

  // Why «Inizia partita» is off: said on the button itself, so nothing else moves.
  const blockReason =
    validNames.length < 3 ? 'Servono almeno 3 giocatori'
      : hasDuplicates ? 'Ci sono nomi duplicati'
        : showEmptySlotErrors ? (emptySlotCount === 1 ? 'Completa o rimuovi il nome mancante' : 'Completa o rimuovi i nomi mancanti')
          : impostorCount === 0 ? 'Aggiungi almeno 1 impostore'
            : deck.size === 0 ? 'Nessuna parola: attiva altre categorie'
              : null

  const handleStart = () => {
    const filtered = names.filter(n => n.trim().length > 0)
    const nextConfig: GameConfig = { camaleonteCount, talpaCount, duration, specialRoles: { buffone: buffoneEnabled && filtered.length >= 5, eterno: eternoEnabled && filtered.length >= 4, duellanti: duellantiEnabled && filtered.length >= 4, romeoGiulietta: romeoGiuliettaEnabled && filtered.length >= 5, riccio: riccioEnabled && filtered.length >= 5, oracolo: oracoloEnabled && filtered.length >= 4 }, ageBand, excludedCategories: activeExclusions, categoryHint }
    setPlayerNames(filtered)
    setConfig(nextConfig)
    rememberLastGroup(filtered, nextConfig)
    startGame()
  }

  // Special roles that will really be dealt: most need a minimum of players.
  const activeSpecialRoles = [
    { on: oracoloEnabled && validNames.length >= 4, emoji: '🔮', name: 'Oracolo' },
    { on: riccioEnabled && validNames.length >= 5, emoji: '🦔', name: 'Riccio' },
    { on: duellantiEnabled, emoji: '⚔️', name: 'Duellanti' },
    { on: buffoneEnabled && validNames.length >= 5, emoji: '🃏', name: 'Buffone' },
    { on: eternoEnabled && validNames.length >= 4, emoji: '🎐', name: 'L\'Eterno' },
    { on: romeoGiuliettaEnabled && validNames.length >= 5, emoji: '💕', name: 'Romeo e Giulietta' },
  ].filter(role => role.on)

  // Player fields: columns, height and name size from the space left for them.
  // The «+ Aggiungi» tile takes a cell of its own until the group is full.
  const canAddPlayer = slots.length < MAX_PLAYERS
  const gridCells = slots.length + (canAddPlayer ? 1 : 0)
  // The gaps take what a full group, in three columns, would leave: adding or removing
  // a name never moves the sections below, and with fewer names the rest stays around them.
  const gapExtra = Math.min(MAX_GAP_EXTRA, Math.floor(Math.max(0, playerSpace - PLAYER_GRID_FULL_HEIGHT) / LOBBY_GAPS))
  const playerGrid = getPlayerGridLayout(gridCells, playerSpace - gapExtra * LOBBY_GAPS)
  const playerLabelFont = Math.round(playerGrid.font * 0.8)
  const playerLabelLeft = playerGrid.cols === 1 ? 14 : 8
  // The ✕ is as wide as two letters of the name, as tall as the field allows.
  const playerRemoveWidth = Math.round(playerGrid.font * 2)
  const playerRemoveHeight = Math.min(playerGrid.cell, 44)
  useLayoutEffect(() => { appliedGapExtra.current = gapExtra }, [gapExtra])

  return (
    // layoutScroll: the fields slide right even when focusing a new one scrolls the lobby.
    <motion.div ref={lobbyRef} layoutScroll className="flex-1 min-h-0 px-4 py-3 overflow-y-auto">
      {/* The lobby fills the screen on every phone: sections scale with its height
          (byHeight) and the player names take the rest. The min-height keeps the
          layout still when the Android keyboard shrinks the WebView: it scrolls instead. */}
      <div
        className="flex flex-col"
        style={{ minHeight: 'max(100%, calc(var(--stage-scene-height, 0px) - 1.5rem - 1px))' }}
      >
        <div className="flex items-center gap-3 mb-2">
          <BackButton onClick={() => goTo('home')} />
          {/* Trimmed to the capitals, so it sits on the middle line of ‹ and ?. */}
          <h2 className="text-xl font-bold text-white [text-box:trim-both_cap_alphabetic]">Nuova partita</h2>
          {/* «Come si gioca», as on Home: to find one's way among ages, roles and categories. */}
          <motion.button
            type="button"
            onClick={() => setShowTutorial(true)}
            className="ml-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-teal-300/40 bg-slate-950/75 text-teal-200 shadow-[0_6px_16px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-sm transition-colors hover:border-teal-200/70 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300"
            aria-label="Come si gioca"
            {...springTap}
          >
            <span aria-hidden="true" className="font-brand text-[24px] leading-none [text-box:trim-both_cap_alphabetic] [text-shadow:0_2px_0_rgba(0,0,0,0.45)]">?</span>
          </motion.button>
        </div>

        {/* Player names: everything the other sections leave goes here, sized for 12
            players, so adding names never moves the rest (see getPlayerGridLayout). */}
        <div
          ref={playerAreaRef}
          className="flex flex-1 flex-col justify-center"
          style={{ minHeight: getPlayerGridMinHeight(gridCells) }}
        >
          {/* popLayout: a removed field leaves the grid at once, fading where it was, and
              the others slide to their new cells (transform only). */}
          <div
            className="relative grid"
            style={{ gridTemplateColumns: `repeat(${playerGrid.cols}, minmax(0, 1fr))`, gap: PLAYER_GRID_GAP }}
          >
            <AnimatePresence initial={false} mode="popLayout">
              {slots.map((slot, i) => {
                const invalid = duplicateIndices.has(i) || (showEmptySlotErrors && slot.name.trim().length === 0)
                return (
                  <motion.div
                    key={slot.id}
                    layout="position"
                    layoutDependency={slots.length}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.15 } }}
                    transition={PLAYER_MOVE}
                    className="relative"
                  >
                    <div className="relative">
                      <span
                        className={`absolute top-1/2 -translate-y-1/2 font-bold pointer-events-none z-10 ${invalid ? 'text-rose-400' : 'text-teal-400'}`}
                        style={{ left: playerLabelLeft, fontSize: playerLabelFont }}
                      >
                        {i + 1}.
                      </span>
                      {slots.length > 3 && (
                        <button
                          onClick={() => removePlayer(i)}
                          className="absolute right-0 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-400 z-10 flex items-center justify-center rounded-lg"
                          style={{ width: playerRemoveWidth, height: playerRemoveHeight, fontSize: playerLabelFont }}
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
                        enterKeyHint="next"
                        placeholder={`Gioc. ${i + 1}`}
                        aria-label={`Nome giocatore ${i + 1}`}
                        aria-invalid={invalid}
                        className={`w-full glass-input rounded-lg ${playerGrid.cols === 1 ? 'rounded-xl' : ''} ${invalid ? '!border-rose-500/80 !bg-rose-500/10' : ''}`}
                        style={{
                          userSelect: 'text',
                          touchAction: 'auto',
                          height: playerGrid.cell,
                          fontSize: playerGrid.font,
                          paddingLeft: playerLabelLeft + playerLabelFont * (i >= 9 ? 1.5 : 0.95) + 4,
                          paddingRight: slots.length > 3 ? playerRemoveWidth : 10,
                        }}
                        maxLength={MAX_PLAYER_NAME_LENGTH}
                      />
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
            {canAddPlayer && (
              <motion.button
                type="button"
                layout="position"
                layoutDependency={slots.length}
                onClick={addPlayerAndFocus}
                className="flex items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-teal-400/45 bg-teal-500/8 font-semibold text-teal-300 transition-colors hover:border-teal-300/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300"
                style={{ height: playerGrid.cell, fontSize: playerLabelFont }}
                aria-label="Aggiungi giocatore"
                {...springTap}
                transition={{ ...springTap.transition, layout: PLAYER_MOVE }}
              >
                <SignIcon sign="+" size={`${playerLabelFont}px`} />
                Aggiungi
              </motion.button>
            )}
          </div>
        </div>

        <Gap extra={gapExtra} />

        {/* Roles, right under the players: faces and numbers, no words. The civilians are
            the rest: they move as the Camaleonte and the Talpa do. */}
        <div>
          <div className="grid gap-1.5" style={{ gridTemplateColumns: 'auto minmax(0, 1fr) minmax(0, 1fr)' }}>
            <div className="glass flex items-center gap-1 rounded-2xl pl-2.5 pr-2" style={{ height: LOBBY_ROW }}>
              <RoleAvatar role="civile" ring={2} style={{ width: ROLE_FACE, height: ROLE_FACE }} />
              <RoleCount value={civilianCount} singular="civile" plural="civili" />
            </div>
            <RoleStepper
              role="camaleonte"
              suggested={isCustomRoles ? suggestion?.[0] : undefined}
              value={camaleonteCount}
              max={effectiveMaxCamaleonte}
              onChange={handleCamaleonteChange}
            />
            <RoleStepper
              role="talpa"
              suggested={isCustomRoles ? suggestion?.[1] : undefined}
              value={talpaCount}
              max={effectiveMaxTalpa}
              onChange={handleTalpaChange}
            />
          </div>
          <HintChoice on={categoryHint} disabled={camaleonteCount === 0} onChange={handleCategoryHintChange} />
        </div>

        <Gap extra={gapExtra} />

        {/* Game duration: each choice says how long it lasts, so no title is needed. */}
        <div className="glass rounded-2xl p-1 flex gap-1">
          {DURATION_OPTIONS.map(option => {
            const selected = duration === option.value
            const recommended = suggestedDuration === option.value
            const unlimited = option.value === 'unlimited'
            const manche = validNames.length >= 3 ? getTotalManche(validNames.length, option.value) : null
            return (
              <motion.button
                key={String(option.value)}
                type="button"
                aria-label={unlimited ? 'Senza limite' : `${option.value} ${option.unitLabel}`}
                aria-pressed={selected}
                onClick={() => handleDurationChange(option.value)}
                style={{ paddingBlock: byHeight(0.5, 0.875) }}
                className={`relative min-w-0 flex-1 rounded-xl px-1 flex flex-col items-center justify-center transition-colors ${
                  selected
                    ? 'bg-teal-500/18 text-white border border-teal-400/35 shadow-[0_4px_18px_rgba(20,184,166,0.12)]'
                    : 'text-slate-400 border border-transparent hover:bg-white/[0.04] hover:text-slate-300'
                }`}
                {...springTap}
              >
                <span className="flex items-baseline gap-1 leading-none">
                  <span className="font-black" style={{ fontSize: unlimited ? byHeight(1.375, 1.625) : byHeight(1.1875, 1.375) }}>
                    {option.valueLabel}
                  </span>
                  {!unlimited && (
                    <span className="whitespace-nowrap" style={{ fontSize: byHeight(0.8125, 0.875) }}>{option.unitLabel}</span>
                  )}
                </span>
                <span className="leading-none mt-1 whitespace-nowrap" style={{ fontSize: byHeight(0.6875, 0.8125) }}>
                  {unlimited
                    ? option.unitLabel
                    : manche !== null
                      ? <><span className={selected ? 'font-bold text-white' : 'font-semibold'}>{manche}</span> manche</>
                      : '\u00a0'}
                </span>
                {recommended && <HangingBadge tone="teal" className="-bottom-2 px-1">Consigliato</HangingBadge>}
              </motion.button>
            )
          })}
        </div>

        <Gap extra={gapExtra} />

        {/* The youngest player's age: which words can be dealt. */}
        <AgeChips ageBand={ageBand} onChange={setAgeBand} />

        <Gap extra={gapExtra} />

        {/* Special roles and word deck side by side. A second line only when there is
            something to say: the active roles' emoji, the categories turned off. */}
        <div className="grid grid-cols-2 gap-2">
          <MenuButton
            icon="⭐"
            title="Ruoli speciali"
            onClick={() => setShowSpecialRoles(true)}
            detail={activeSpecialRoles.length > 0 && (
              <p className="truncate leading-tight tracking-[0.15em]" style={{ fontSize: byHeight(0.875, 1) }}>
                <span aria-hidden="true">{activeSpecialRoles.map(role => role.emoji).join('')}</span>
                <span className="sr-only">{activeSpecialRoles.map(role => role.name).join(', ')}</span>
              </p>
            )}
          />
          {/* Word categories: what the deck draws from. */}
          <MenuButton
            icon="🗂️"
            title="Categorie"
            onClick={() => setShowCategories(true)}
            detail={someCategoriesOff && (
              <p className="truncate leading-tight text-teal-400" style={{ fontSize: byHeight(0.75, 0.8125) }}>
                {deck.enabledNames.length} di {deck.categoryNames.length} attive
              </p>
            )}
          />
        </div>
        <Gap extra={gapExtra} />

        <motion.button
          onClick={handleStart}
          disabled={!canStart}
          style={{ fontSize: byHeight(1.125, 1.25), height: LOBBY_ROW }}
          className={`w-full shrink-0 rounded-2xl font-bold transition-all flex flex-col items-center justify-center leading-tight ${
            canStart
              ? 'glass-button'
              : 'bg-white/5 text-slate-500 cursor-not-allowed border border-white/5'
          }`}
          whileHover={canStart ? springTap.whileHover : {}}
          whileTap={canStart ? springTap.whileTap : {}}
          transition={springTap.transition}
        >
          Inizia partita
          {blockReason && (
            <span className="mt-0.5 font-semibold text-rose-300/90" style={{ fontSize: byHeight(0.75, 0.8125) }}>{blockReason}</span>
          )}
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
                  image: oracoloImage,
                  accent: '#a78bfa',
                  enabled: oracoloEnabled,
                  minPlayers: 4,
                  slotCost: 1,
                },
                {
                  id: 'riccio',
                  label: 'Il Riccio',
                  emoji: '🦔',
                  description: 'Se eliminato, trascina con sé un altro giocatore.',
                  image: riccioImage,
                  accent: '#fbbf24',
                  enabled: riccioEnabled,
                  minPlayers: 5,
                  slotCost: 1,
                },
                {
                  id: 'duellanti',
                  label: 'I Duellanti',
                  emoji: '⚔️',
                  description: 'Due nemici: il primo eliminato cede 1 punto all\'altro.',
                  image: duellantiImage,
                  accent: '#60a5fa',
                  enabled: duellantiEnabled,
                  minPlayers: 4,
                  slotCost: 2,
                },
                {
                  id: 'buffone',
                  label: 'Il Buffone',
                  emoji: '🃏',
                  description: 'Civile: +2 punti se si fa eliminare al primo turno.',
                  image: buffoneImage,
                  accent: '#f87171',
                  enabled: buffoneEnabled,
                  minPlayers: 5,
                  slotCost: 1,
                },
                {
                  id: 'eterno',
                  label: 'L\'Eterno',
                  emoji: '🎐',
                  description: 'Vota anche da eliminato; in parità decide chi esce.',
                  image: eternoImage,
                  accent: '#22d3ee',
                  enabled: eternoEnabled,
                  minPlayers: 4,
                  slotCost: 1,
                },
                {
                  id: 'romeoGiulietta',
                  label: 'Romeo & Giulietta',
                  emoji: '💕',
                  description: 'Due giocatori legati: se uno cade, cade anche l\'altro.',
                  image: romeoGiuliettaImage,
                  accent: '#f472b6',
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
          {showTutorial && <Tutorial onClose={() => setShowTutorial(false)} />}
        </AnimatePresence>

        <AnimatePresence>
          {showCategories && (
            <CategoriesOverlay
              categories={deck.options}
              customEntries={customWords}
              onAddCustom={addCustomWords}
              onRemoveCustom={removeCustomWords}
              onToggle={toggleCategory}
              onClose={() => setShowCategories(false)}
            />
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}

/** Space between lobby sections: 12px on the smallest phones, 18px from 900px up,
 *  plus `extra`, an equal share of what a full group of names leaves. */
function Gap({ extra }: { extra: number }) {
  return <div aria-hidden="true" className="shrink-0" style={{ height: `calc(${byHeight(0.75, 1.125)} + ${extra}px)` }} />
}

/** How a player field slides to its new cell: quick, without bouncing. */
const PLAYER_MOVE = { type: 'spring', stiffness: 500, damping: 40 } as const

/** Height of the lobby's rows of tiles (roles, Ruoli speciali and Categorie, Inizia
 *  partita), and the size of the faces and of the − + circles in the role tiles. */
const LOBBY_ROW = byHeight(3.25, 4.25)
const ROLE_FACE = byHeight(2, 2.375)
const ROLE_DISC = byHeight(1.75, 2)
const COUNT_CELL = { height: LOBBY_ROW }

const BADGE_TONES = {
  teal: 'border-teal-300/25 text-teal-300',
  amber: 'border-amber-300/35 text-amber-300',
} as const

/** «Consigliato» hanging half out of the bottom of its box: nothing else moves. */
function HangingBadge({ tone, className, children }: { tone: keyof typeof BADGE_TONES; className: string; children: ReactNode }) {
  return (
    <span className={`pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border bg-slate-900/95 py-0.5 text-[9px] font-black uppercase leading-none tracking-[0.04em] shadow-[0_3px_10px_rgba(0,0,0,0.35)] ${BADGE_TONES[tone]} ${className}`}>
      {children}
    </span>
  )
}

/** A role count that rolls to its new value, so the civilians are seen to move: old and
 *  new number share one grid cell, and only transform and opacity animate. `live` reads
 *  the change aloud; not for the civilians, who change with every name typed. Each number
 *  is trimmed to its digits in a cell as tall as the tile: the digits themselves, not the
 *  font's line, sit on the tile's middle line. */
function RoleCount({ value, singular, plural, live = false }: { value: number; singular: string; plural: string; live?: boolean }) {
  return (
    <span
      className="inline-grid min-w-[0.7em] justify-items-center overflow-hidden font-bold leading-none tabular-nums text-white"
      style={{ fontSize: byHeight(1.375, 1.625) }}
      aria-live={live ? 'polite' : undefined}
    >
      <span className="sr-only">{value} {value === 1 ? singular : plural}</span>
      <AnimatePresence initial={false}>
        <motion.span
          key={value}
          aria-hidden="true"
          className="[grid-area:1/1] content-center [text-box:trim-both_cap_alphabetic]"
          style={COUNT_CELL}
          initial={{ y: '-60%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '60%', opacity: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 30 }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

const ROLE_NAMES = { camaleonte: ['Camaleonte', 'Camaleonti'], talpa: ['Talpa', 'Talpe'] } as const

interface RoleStepperProps {
  role: keyof typeof ROLE_NAMES
  value: number
  max: number
  /** The balanced value, when the group has moved away from it. */
  suggested?: number
  onChange: (v: number) => void
}

/** Camaleonte or Talpa: − face number +. The buttons are as tall as the tile; the circle shows. */
function RoleStepper({ role, suggested, value, max, onChange }: RoleStepperProps) {
  const [singular, plural] = ROLE_NAMES[role]
  const step = (up: boolean) => {
    const disabled = up ? value >= max : value <= 0
    return (
      <button
        type="button"
        onClick={() => onChange(value + (up ? 1 : -1))}
        disabled={disabled}
        aria-label={`${singular}: uno ${up ? 'in più' : 'in meno'}`}
        className={`flex shrink-0 items-center justify-center ${disabled ? 'cursor-not-allowed' : ''}`}
      >
        <span
          className={`flex items-center justify-center rounded-full border border-white/10 transition-colors ${
            disabled ? 'bg-white/3 text-slate-600' : 'bg-white/5 text-white hover:bg-white/10'
          }`}
          style={{ width: ROLE_DISC, height: ROLE_DISC }}
        >
          <SignIcon sign={up ? '+' : '−'} size={byHeight(0.8125, 0.9375)} />
        </span>
      </button>
    )
  }
  return (
    <div className="glass relative flex min-w-0 items-stretch justify-between rounded-2xl px-1" style={{ height: LOBBY_ROW }}>
      {step(false)}
      <span className="flex items-center gap-1">
        <RoleAvatar role={role} ring={2} style={{ width: ROLE_FACE, height: ROLE_FACE }} />
        <RoleCount value={value} singular={singular} plural={plural} live />
      </span>
      {step(true)}
      {suggested !== undefined && suggested !== value && (
        <HangingBadge tone="amber" className="-bottom-1.5 px-1.5">Consigliato: {suggested}</HangingBadge>
      )}
    </div>
  )
}

/** Ruoli speciali / Categorie: icon and title, from the left so the two icons line up;
 *  `detail` only when something is set. */
function MenuButton({ icon, title, detail, onClick }: { icon: string; title: string; detail: ReactNode; onClick: () => void }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      className="glass flex min-w-0 items-center gap-1.5 rounded-2xl px-2.5"
      style={{ minHeight: LOBBY_ROW }}
      {...springTap}
    >
      <span aria-hidden="true" className="shrink-0 leading-none" style={{ fontSize: byHeight(1.5, 1.875) }}>{icon}</span>
      <div className="min-w-0 text-left">
        <p className="truncate font-semibold leading-tight text-white" style={{ fontSize: byHeight(1, 1.125) }}>{title}</p>
        {detail}
      </div>
    </motion.button>
  )
}

/**
 * Aiuto al Camaleonte, on a line of its own under the roles: the question and Sì / No,
 * so nobody has to guess what it does. With no Camaleonte it greys out.
 */
function HintChoice({ on, disabled, onChange }: { on: boolean; disabled: boolean; onChange: (on: boolean) => void }) {
  const shown = on && !disabled
  return (
    <div
      role="radiogroup"
      aria-label="Il Camaleonte vede la categoria?"
      className={`mt-2.5 flex items-center justify-between gap-3 glass rounded-2xl px-3 ${disabled ? 'opacity-40' : ''}`}
      style={{ paddingBlock: byHeight(0.5, 0.625) }}
    >
      <span aria-hidden="true" className="flex items-center gap-2 leading-tight text-balance text-slate-200" style={{ fontSize: byHeight(0.75, 0.875) }}>
        <RoleAvatar role="camaleonte" ring={0} className="h-6 w-6" />
        Il Camaleonte vede la categoria?
      </span>
      <div className="flex shrink-0 gap-1">
        {[true, false].map(value => {
          const selected = shown === value
          return (
            <button
              key={String(value)}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              onClick={() => onChange(value)}
              className={`rounded-lg px-2.5 font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300 ${selected
                ? (value ? 'bg-teal-400 text-slate-950' : 'bg-slate-500 text-white')
                : 'bg-white/5 text-slate-300 ring-1 ring-inset ring-white/15'}`}
              style={{ height: byHeight(2, 2.5), minWidth: byHeight(2.25, 2.75), fontSize: byHeight(0.875, 1) }}
            >
              {value ? 'Sì' : 'No'}
            </button>
          )
        })}
      </div>
    </div>
  )
}
