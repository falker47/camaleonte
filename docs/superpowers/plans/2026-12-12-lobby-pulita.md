# Lobby pulita Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Lobby senza scritte fuori dai riquadri: età come riga sotto i nomi, ruoli in una riga di facce e numeri con i Civili calcolati, «Consigliato: N» sotto il riquadro cambiato.

**Architecture:** Solo interfaccia. `SetupScreen` cambia disposizione e componenti locali; `AgeChips` diventa la riga dell'età (usata anche dal tutorial in demo); la faccia dei Civili esce dal tutorial in un componente condiviso. Nessuna regola, punto o stato del `gameStore` cambia.

**Tech Stack:** React 19, TypeScript, Tailwind v4, Framer Motion.

**Spec:** `docs/superpowers/specs/2026-12-12-lobby-pulita-design.md`

## Global Constraints

- Testi visibili in italiano; nessuna dipendenza nuova.
- Misure con `byHeight(min, max)` legato a `--stage-tall` (AGENTS.md).
- Niente scroll dove oggi non c'è a 360×640, 375×667, 393×852, 412×915; nessuna sovrapposizione (memoria «pulsanti senza sovrapposizioni»).
- Testo di marchio (Luckiest Guy) e titolo centrati con `[text-box:trim-both_cap_alphabetic]` su un elemento interno, non sul contenitore flex.
- Commit solo quando lo chiede Maurizio.

## Review Focus

- Tastiera aperta (altezza 360 a larghezza 360): i nomi non devono calare (correzione già fatta in `SetupScreen`, da non perdere).
- 12 giocatori a 360 di larghezza: Civili «10» a due cifre, i tre riquadri dei ruoli non devono uscire dalla riga (`scrollWidth === clientWidth`).
- 0 Camaleonti: la domanda sulla categoria resta grigia e non toccabile; «Aggiungi almeno 1 impostore» sul bottone.
- «Consigliato: N» su entrambi i riquadri insieme (es. 8 giocatori con 2 Camaleonti e 1 Talpa): niente sovrapposizioni con la riga sotto.
- Screen reader: nomi dei ruoli negli `aria-label` («Camaleonte: uno in più», «3 civili»), gruppo «Età del più giovane».

---

### Task 1: Faccia dei Civili condivisa e riga dell'età

**Files:**
- Create: `src/components/CivileAvatar.tsx`
- Modify: `src/components/Tutorial.tsx` (rimuove la sua `CivileAvatar`, importa la nuova; testo del passo «Parole su misura»)
- Modify: `src/components/AgeChips.tsx`

**Interfaces:**
- Produces: `CivileAvatar({ className?: string; style?: CSSProperties })` — cerchio indaco con l'omino, come oggi nel tutorial.
- Produces: `AgeChips({ ageBand, onChange?, demo? })` invariata nella firma; ora rende una riga `glass` a tutta larghezza con tre bottoni «N+ gruppo» su una riga sola (gruppo da `AGE_BAND_OPTIONS[].group` in minuscolo), alti `byHeight(1.75, 2.25)` dentro `p-1`; niente scritta «Più giovane»; `role="group" aria-label="Età del più giovane"` resta.

- [ ] Step 1: creare `CivileAvatar.tsx` e usarlo nel tutorial; `npm run build` passa.
- [ ] Step 2: riscrivere `AgeChips` come sopra; il numero in `font-brand` dentro uno `span` con il trim.
- [ ] Step 3: testo del tutorial: «Sotto i giocatori scegli l'età del più giovane: …» (resto invariato).
- [ ] Step 4: `npm run build` passa.

### Task 2: Lobby in `SetupScreen`

**Files:**
- Modify: `src/screens/SetupScreen.tsx`

**Interfaces:**
- Consumes: `CivileAvatar`, `AgeChips` (Task 1).

- [ ] Step 1: intestazione: `h2` «Nuova partita» con il testo in uno `span` trimmato.
- [ ] Step 2: via la riga «Giocatori (n)» + età; dopo i nomi `Gap`, poi `AgeChips`, `Gap`, durata. `LOBBY_GAPS = 5`.
- [ ] Step 3: via l'intestazione «Ruoli» e `RoleCounts`; `RoleCounter` sostituito da `RoleRow` (griglia `auto 1fr 1fr`, gap 6 px): Civili (faccia + `Count`, `aria-label` «N civili»), poi `RoleStepper` per Camaleonte e Talpa: «− faccia numero +», riquadro alto `byHeight(2.75, 3.25)`, tasto alto quanto il riquadro con cerchio `byHeight(1.75, 2.125)`; `Count` anima il numero; «Consigliato: N» ambra appeso sotto (`-bottom-1.5`) quando `isCustomRoles` e il valore differisce. Limiti e `onChange` come oggi (`effectiveMaxCamaleonte`, `effectiveMaxTalpa`).
- [ ] Step 4: `HintChoice`: testo «Il Camaleonte vede la categoria?», faccia del Camaleonte 20 px al posto del pallino, `mt-2.5`; `aria-label` invariato.
- [ ] Step 5: Ruoli speciali e Categorie: icona `byHeight(1.5, 1.875)`, titolo `byHeight(1, 1.125)`, seconda riga solo con ruoli attivi (emoji) o categorie spente («N di M attive»).
- [ ] Step 6: `npm run build` e `npm run test:core` passano.

### Task 3: README

**Files:**
- Modify: `README.md` (righe 13, 66, 72)

- [ ] Step 1: «Accanto ai giocatori» / «nella riga dei giocatori» → «sotto i giocatori»; la domanda diventa «Il Camaleonte vede la categoria?».

### Task 4: Verifica e prima/dopo

- [ ] Step 1: script Playwright sulla lobby a 360×640, 375×667, 393×852, 412×915 con 3, 5, 8, 12 giocatori e con 8 giocatori fuori dai consigliati: scroll, altezza nomi, `scrollWidth` dei riquadri ruoli, stacco tra «Consigliato» e la riga sotto (≥ 0); confronto con `master` per lo scroll.
- [ ] Step 2: tastiera simulata (360×360 dopo il focus su un nome): altezza nomi invariata.
- [ ] Step 3: immagini prima/dopo in `.claude/preview/lobby-pulita/` e anteprima.
