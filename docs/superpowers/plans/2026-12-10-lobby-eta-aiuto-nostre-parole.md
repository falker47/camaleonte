# Lobby nuova: età, Aiuto al Camaleonte e «Le nostre parole» — piano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** età e Aiuto al Camaleonte nella lobby, pannello Categorie 2×4 senza scroll, ottava categoria «Le nostre parole» scritta dal gruppo.

**Architecture:** regole pure nuove in `src/utils/customWords.ts` e `src/utils/setupDefaults.ts` (nel build dei test); parole salvate in una chiave `Preferences` a parte, tenute nel `gameStore` e unite a `wordPairs` all'avvio della manche. La lobby tiene età e aiuto come stato proprio; il pannello Categorie diventa griglia più vista editor.

**Tech Stack:** React 19, TypeScript, Tailwind v4, Framer Motion, Zustand, Capacitor Preferences, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-10-lobby-eta-aiuto-nostre-parole-design.md` (mockup approvato: `.claude/preview/lobby-nuova/mock.tsx`, misure e classi da riprendere da lì).

## Global Constraints

- Testi visibili in italiano; «Tutte attive» / «N di M attive» (Maurizio, 10/12).
- Nessuna dipendenza nuova; `package-lock.json` intatto.
- Verifica a 360×640 e 412×915; lobby con 4 giocatori senza scroll a 360×640.
- Gettoni età 28 px → 36 px (`byHeight(1.75, 2.25)`), niente area di tocco sopra i campi giocatori.
- Nessun commit senza richiesta di Maurizio; il ramo Ruoli speciali (f4e9e11) resta nella sua sessione.
- File che il build dei test compila: import runtime con estensione `.js`.

## Review Focus

- Ultima voce nostra tolta con le altre 7 categorie spente: il mazzo non resta vuoto (le 7 si riaccendono).
- Voce nostra già uscita, poi tolta: la memoria delle voci uscite non si rompe (`pickWordPair` la dimentica).
- Gruppo salvato in 1.5.0 senza `categoryHint`: segue il suggerimento; con `false` esplicito e 3-4 giocatori resta spento.
- Parole con accenti, apostrofi, maiuscole diverse: «Caffè» e «caffe'» non devono passare come due voci diverse se uguali a meno di maiuscole/spazi.
- Partita salvata con una coppia nostra e voci poi cambiate: la partita riprende con la sua coppia.

---

### Task 1: Ribilanciamento dal ramo

- [ ] `git cherry-pick -n 3544a5d` (porta `SUGGESTED_ROLES` 3-4 → `[1, 0]`, `getSuggestedCategoryHint`, README, Tutorial, test) senza commit.
- [ ] `npm run test:core` → tutto verde.

### Task 2: Regole delle nostre parole

**Files:** Create `src/utils/customWords.ts`, `tests/customWords.test.mjs`; Modify `src/store/types.ts` (`WordPair.anyAge?: boolean`), `src/utils/pickWordPair.ts` (`getWordAge` → 6 se `pair.anyAge`; `Pick` con `anyAge`), `tsconfig.test.json`.

**Interfaces (Produces):**
- `CUSTOM_CATEGORY = 'Le nostre parole'`, `MAX_CUSTOM_WORD_LENGTH = 30`, `MAX_CUSTOM_ENTRIES = 100`
- `interface CustomEntry { wordA: string; wordB: string; wordC?: string }`
- `addCustomEntry(entries: readonly CustomEntry[], words: readonly string[]): { entries: CustomEntry[] } | { error: string }` — nuova voce in testa
- `serializeCustomWords(entries): string` / `parseCustomWords(raw: string | null): CustomEntry[]` (`{ version: 1, entries }`, dati rotti → `[]`, voci non valide scartate)
- `toCustomWordPairs(entries): WordPairEntry[]` → `{ ...entry, category: CUSTOM_CATEGORY, anyAge: true }`

Messaggi d'errore (testi fissi): «Scrivi almeno due parole.», «Al massimo 30 lettere per parola.», «Solo lettere: il Camaleonte deve poterla scrivere.», «Le parole devono essere diverse.», «Questa voce c'è già.», «Al massimo 100 voci: togline qualcuna.»

- [ ] Test: due parole ok (spazi ripuliti, terza vuota omessa); una sola parola → errore; 31 lettere → errore; «Fiat 500» → errore lettere; «Caffè», «L'aquila», «Gratta-e-vinci» ok; «Mare»/«mare» → diverse; stessa voce in altro ordine/maiuscole → già c'è; 100 voci → pieno; parse di JSON rotto → `[]`; round-trip; con `ageBand: 6` e `needsTriple:false` una voce nostra è giocabile, con `needsTriple:true` solo se ha `wordC`; `getWordsForAge` a 6 dà tutte le parole.
- [ ] Run `npm run test:core` → FAIL (modulo mancante).
- [ ] Implementare; lettere ammesse `/^[\p{L}' -]+$/u` (apostrofo anche `’`).
- [ ] Run `npm run test:core` → PASS.

### Task 3: Salvataggio e partita

**Files:** Modify `src/store/gameStorage.ts` (chiave `camaleonte.custom-words`, read/write in coda), `src/store/gamePersistence.ts` (restore all'avvio, salvataggio a ogni cambio dopo il restore, come `seenPairs`), `src/store/gameStore.ts`.

**Interfaces (Produces):** store `customWords: CustomEntry[]`, `setCustomWords(entries: CustomEntry[]): void`. Tolti `setCategoryHint` e la conservazione di `categoryHint` in `setConfig` / `rememberLastGroup` (ora lo passa la lobby).

- [ ] `startGame`: `pickWordPair([...wordPairs, ...toCustomWordPairs(customWords)], …)`; la coppia distribuita tiene `category`.
- [ ] `submitCamaleonteGuess`: parole note = parole del gioco + parole nostre.
- [ ] `npm run build` → verde.

### Task 4: Default della lobby

**Files:** Create `src/utils/setupDefaults.ts` (sposta `getInitialSetup` da `SetupScreen`), `tests/setupDefaults.test.mjs`; Modify `tsconfig.test.json`.

**Interfaces (Produces):** `getInitialSetup(playerNames: string[], config: GameConfig): { slots: {id:number; name:string}[]; rolesManualOverride: boolean; durationManualOverride: boolean; specialRoles: NonNullable<GameConfig['specialRoles']>; categoryHint: boolean; categoryHintManualOverride: boolean }`

- [ ] Test: gruppo di 4 con `[0,1]` → `rolesManualOverride` false; gruppo di 4 con `[1,1]` → true; gruppo di 6 con `[0,1]` → true; nessun gruppo → hint true, non a mano; gruppo di 4 senza `categoryHint` → true, non a mano; gruppo di 4 con `false` → false, a mano; gruppo di 7 con `true` → true, a mano.
- [ ] FAIL → implementare → PASS.

### Task 5: Lobby

**Files:** Create `src/components/AgeChips.tsx` (sostituisce `AgeSteps`, con colori `AGE_STEPS`; prop `demo`); Modify `src/screens/SetupScreen.tsx`, `src/components/Tutorial.tsx` (scena età con `AgeChips demo` e descrizione della fascia).

- [ ] Riga «Giocatori (N)» + `PIÙ GIOVANE [6+][10+][14+]` (gruppo con `aria-label` «Età del più giovane», ogni gettone `aria-pressed`, `aria-label` «6 anni, bambini» ecc.).
- [ ] Interruttore «Aiuto: categoria» nel riquadro del Camaleonte (`role="switch"`, area di tocco `before:-inset-y-2`), descrizione «Non ha la parola: bluffa!»; con 0 Camaleonti grigio e disattivato; default dal suggerimento finché non toccato.
- [ ] Pulsante Categorie senza gettone età, «Tutte attive» / «N di M attive»; `handleStart` passa `categoryHint`.

### Task 6: Pannello Categorie ed editor

**Files:** Modify `src/components/CategoriesOverlay.tsx`, `src/screens/SetupScreen.tsx`.

- [ ] Pannello alto quanto il telefono (`h-full max-h-[920px]`), griglia `grid-cols-2` con righe `minmax(84px,1fr)`, scroll solo se non ci sta; riquadri del mockup (`Tile`, `NostreTile` con sfondo a quaderno).
- [ ] «Le nostre parole»: vuota → tocco apre l'editor, fuori dai conti; con voci → si accende/spegne, «✎ Modifica» a parte apre l'editor; voce aggiunta la accende; ultima voce tolta con le altre spente → le altre si riaccendono.
- [ ] Vista editor come nel mockup: «‹ Categorie», titolo, «N voci · per ogni età», campi Parola 1 / Parola 2 / 3ª (facoltativa), «Aggiungi», messaggio sotto, elenco con ✕ (44 px), «Fatto» torna alla griglia.

### Task 7: Testi

- [ ] README (preparazione, categorie con ottava, età nella lobby, aiuto nel riquadro del Camaleonte, «Le nostre parole»), tutorial (passo età/categorie).

### Task 8: Verifica

- [ ] `npm run build` e `npm run test:core` verdi.
- [ ] Anteprima a 360×640 e 412×915: lobby 3, 4, 6, 12 giocatori; pannello Categorie vuota e con voci; editor (errore, aggiunta, togli); partita con sole parole nostre a 6+ e aiuto acceso («Categoria: Le nostre parole»).
- [ ] Prima/dopo nel pannello Anteprima.
