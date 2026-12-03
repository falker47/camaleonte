# Fasce d'età delle parole: piano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** sostituire la Modalità Famiglia con l'età del giocatore più giovane (6+, 10+, 14+). Ogni parola ha un'età minima e il gioco distribuisce solo le parole che rientrano nella fascia.

**Architecture:**
- Le età stanno in `src/data/wordAges.ts`, generato una volta dalla bozza approvata.
- Le regole pure stanno in `src/utils/pickWordPair.ts`, accanto al filtro che già usano il Setup e `startGame`: età di una parola, parole che rientrano nella fascia, fascia di una configurazione salvata.
- L'interfaccia cambia solo nel pannello Categorie e nell'etichetta sotto la riga Categorie del Setup.

**Tech Stack:** React 19, TypeScript, Zustand. I test girano con `node --test` sulla build `.test-build` (`npm run test:core`).

**Spec:** `docs/superpowers/specs/2026-12-03-eta-parole-design.md`

## Stato

- **Fase dati fatta.** Maurizio ha approvato la bozza il 03/12/2026, senza modifiche.
  - La fonte è nella cartella note condivise: `eta-parole-bozza.txt` (una riga per voce, `Parola=età[l|t]`) e lo script di controllo `eta-parole-build.cjs`.
  - Le copie di lavoro stanno in `.claude/preview/eta-parole/`, cartella ignorata da git.
  - Le parole sono 1547: 744 a 6, 541 a 10, 262 a 14. Di queste, 40 sono a 14 per il tema (codice `t`; Guerra compare in due voci).
- **Il codice parte dopo il merge in `master`** di tre lavori:
  - il branch delle parole `claude/audit-triplette-parole-890c69`;
  - il branch Categorie `claude/categorie-partita-14d6af`, che al 03/12 è tutto non committato nel suo worktree;
  - la PR #31.
- File e simboli citati sotto vengono dal worktree Categorie al 03/12: il Task 0 li ricontrolla. Anche la PR #32 tocca `SetupScreen.tsx`.
- **Esecuzione:** la fa Claude nella sessione del worktree `competent-murdock-cd2807`, con superpowers:executing-plans, poi un revisore controlla tutto il branch. Lo ha scelto Maurizio il 03/12.

## Global Constraints

- Le età ammesse sono `6 | 10 | 14`. Una parola senza età durante il gioco vale 14.
- Una voce è ammessa se ha almeno 2 parole entro la fascia, 3 con più Talpe. Si distribuiscono solo quelle parole; le altre non vanno a nessuno.
- La memoria delle voci già uscite usa `getPairKey` della voce intera, mai della coppia ridotta.
- Nessun ripiego sul mazzo intero: se non resta niente, `pickWordPair` restituisce `null` come oggi.
- Se `GameConfig.ageBand` manca vale 14. Salvataggi vecchi: `familyMode: true` diventa 10, tutto il resto 14. `familyMode` si legge ancora ma non si scrive più; si scrive solo `ageBand`. Chi installa parte da 14+.
- `notForFamily` sparisce da tipi, dati e test.
- I testi visibili sono in italiano. Il selettore parla dell'età del più giovane del gruppo: nessun testo deve presentare l'app come rivolta ai bambini, perché `privacy.html` dice che non è rivolta ai minori di 13 anni.
- Le modifiche visive si mostrano come prima e dopo nel pannello Anteprima, e si va avanti solo con l'ok di Maurizio.
- Commit solo quando lo chiede Maurizio, push solo con il suo ok. Gli altri worktree non si toccano.
- Verifica finale: `npm run test:core` e `npm run build` senza errori.

## Review Focus

1. **Ultimo gruppo salvato con una versione vecchia**, con `familyMode: true` e senza `ageBand`: il Setup si apre su 10+ e alla partenza scrive `ageBand: 10`, senza `familyMode`. Test nel Task 2.
2. **Partita salvata a metà manche con la versione vecchia:** riprende con la `wordPair` già distribuita, anche se contiene parole sopra la fascia; la fascia vale dalla manche successiva. Test nel Task 2: uno snapshot con `familyMode: true` è valido e `getAgeBand` dà 10.
3. **Cambio di fascia con la memoria piena:** passando da 14+ a 6+ dopo molte partite, il mazzo a 6+ ricomincia solo sulle proprie voci e non ripete l'ultima giocata. Test nel Task 3.
4. **Stessa parola scritta con maiuscole o spazi diversi** (`Luna park` e `Luna Park`): l'età si trova lo stesso. Test nel Task 1.
5. **Il Camaleonte eliminato scrive la parola esclusa dalla fascia** (Tafano in Zanzara / Mosca / Tafano a 6+): non vale come parola dei Civili, perché non è mai stata distribuita. Test nel Task 1 su `getWordsForAge`; `startGame` distribuisce solo quelle parole (Task 3).

---

### Task 0: Riallineare dopo il merge

- [ ] Portare il branch su `master` aggiornato con `git rebase origin/master`. Il commit a140a78 contiene solo documentazione.
- [ ] Ricontrollare la bozza contro l'elenco unito.
  - Run: `node "<cartella note>/eta-parole-build.cjs" src/data/wordPairs.ts "<cartella note>/eta-parole-bozza.txt" "<scratchpad>/dati.js"`
  - Expected: `voci N` uguale al numero di voci in `wordPairs.ts`, nessuna riga che non corrisponde, e Scopa come unico conflitto.
- [ ] Per ogni voce o parola nuova o cambiata dal merge, proporre l'età con i criteri dello spec, farla confermare a Maurizio e aggiornare la bozza nella cartella note. Un esempio: «Gioco d'azzardo», se il merge tiene la riga della PR #31 invece di «Gioco di carte» del branch parole.
- [ ] Controllare che ci siano ancora, come descritti sotto: `PairFilter`, `isPairAllowed`, le props di `CategoriesOverlay`, `FAMILY_EXCLUDED_COUNT` e i test Famiglia in `pairMemory.test.mjs` e `lastGroup.test.mjs`.

### Task 1: Età delle parole

**Files:**
- Create: `src/data/wordAges.ts`
- Modify: `src/store/types.ts`, per il tipo `AgeBand`
- Modify: `src/utils/pickWordPair.ts`
- Modify: `tsconfig.test.json`, per includere `src/data/wordAges.ts`
- Create: `tests/wordAges.test.mjs`

**Interfaces:**
- Produces:
  - `export type AgeBand = 6 | 10 | 14` in `types.ts`.
  - `WORD_AGES: Record<string, AgeBand>`: ogni parola una volta sola, con la chiave scritta come in `wordPairs.ts` (prima occorrenza).
  - `WORD_AGE_EXCEPTIONS: Record<string, Record<string, AgeBand>>`: la chiave esterna è il `getPairKey` della voce, quella interna la parola come è scritta. Oggi c'è solo `'briscola|rubamazzo|scopa': { Scopa: 10 }`, con `Scopa: 6` in `WORD_AGES`.
  - In `pickWordPair.ts`:
    - `normalizeWord(word: string): string`: trim, spazi compressi, `toLocaleLowerCase('it')`. `getPairKey` passa a usarla.
    - `getWordAge(word: string, pair: WordPair): AgeBand`: cerca prima l'eccezione della voce, poi la tabella; se non trova niente dà 14.
    - `getWordsForAge(pair: WordPair, ageBand: AgeBand): string[]`: le parole della voce con età ≤ fascia, nell'ordine wordA, wordB, wordC.

- [ ] Generare `wordAges.ts` dalla bozza.
  - Aggiungere a `eta-parole-build.cjs` l'opzione `--ts <file>`, che scrive il file.
  - In testa al file, un commento con i criteri 6/10/14 e questa regola: «ogni parola nuova di `wordPairs.ts` va aggiunta qui; un test fallisce se manca».
  - Una parola per riga, raggruppate per categoria con `// ──── Categoria ────`. I codici diventano commenti in fondo alla riga: `// lettura` e `// tema`.
  - Ricopiare lo script aggiornato nella cartella note.
- [ ] Scrivere i test in `tests/wordAges.test.mjs`:
  - `every word of the list has an age`: per ogni parola di ogni voce c'è una riga in tabella o un'eccezione della sua voce. Si confronta con `normalizeWord`, e l'elenco delle mancanti deve essere `[]`.
  - `no age is left for a word no longer in the list`:
    - ogni chiave di `WORD_AGES` compare in almeno una voce;
    - ogni eccezione punta a una voce che esiste e a una sua parola.
  - `ages are only 6, 10 or 14`.
  - `delicate words are only for 14+`: `DELICATE_WORDS` è la lista ordinata delle 40 parole diverse con codice `t` nella bozza. Per ognuna, `getWordAge` sulla voce che la contiene deve dare 14. Questo test sostituisce `Family mode leaves out exactly the entries approved for exclusion`.
  - `an exception changes the age only in its entry`: Scopa vale 10 in Briscola / Scopa / Rubamazzo e 6 in Scopa / Mocio / Aspirapolvere.
  - `case and spaces do not matter`: `getWordAge('  luna   PARK ', voce)` è uguale all'età di `Luna park`.
  - `a word without an age counts as 14`: `getWordAge('Parola inventata', { wordA: 'Parola inventata', wordB: 'Gatto' })` dà 14.
  - `only words within the band are dealt`: per Zanzara / Mosca / Tafano, `getWordsForAge` a 6 dà `['Zanzara', 'Mosca']` e a 14 tutte e tre.
- [ ] Run: `npm run test:core`. Expected: FAIL, perché `wordAges` e le funzioni non esistono ancora.
- [ ] Implementare tipo, dati e funzioni.
- [ ] Run: `npm run test:core`. Expected: PASS. I vecchi test Famiglia passano ancora.

### Task 2: Fascia nella configurazione e nei salvataggi

**Files:**
- Modify: `src/store/types.ts`, in `GameConfig`
- Modify: `src/utils/pickWordPair.ts`
- Modify: `src/store/gameSnapshot.ts`, in `isGameConfig`
- Modify: `src/store/gameStore.ts`, nella configurazione iniziale
- Test: `tests/pairMemory.test.mjs`, `tests/lastGroup.test.mjs`, `tests/gameSnapshot.test.mjs`

**Interfaces:**
- Consumes: `AgeBand` (Task 1).
- Produces:
  - `GameConfig.ageBand?: AgeBand`.
  - `GameConfig.familyMode?: boolean`, con il commento `@deprecated`: si legge solo dai salvataggi fatti prima delle fasce.
  - `getAgeBand(config: Pick<GameConfig, 'ageBand' | 'familyMode'>): AgeBand` in `pickWordPair.ts`, accanto a `getExcludedCategories`.

- [ ] Scrivere i test:
  - In `pairMemory`, `the age band of a saved config`:
    - `{}` → 14
    - `{ familyMode: false }` → 14
    - `{ familyMode: true }` → 10
    - `{ ageBand: 6 }` → 6
    - `{ ageBand: 14, familyMode: true }` → 14
  - In `lastGroup`, sostituire `Family mode is remembered with the group and must be a boolean` con `the age band is remembered with the group and must be 6, 10 or 14`:
    - `ageBand: 6` sopravvive a serializza e rileggi;
    - un gruppo vecchio senza il campo dà `undefined`;
    - `ageBand: 8` e `ageBand: '10'` danno `null`.
  - Sempre in `lastGroup`, `an old group with Family mode still reads`: `{ familyMode: true }` si legge e `getAgeBand` dà 10.
  - In `gameSnapshot`:
    - `ageBand: 10` sopravvive a serializza e rileggi;
    - un `ageBand` non valido rende lo snapshot non valido;
    - uno snapshot vecchio con `familyMode: true` resta valido.
- [ ] Run: `npm run test:core`. Expected: FAIL.
- [ ] Implementare:
  - `isGameConfig` accetta `ageBand` assente oppure 6, 10 o 14, e il controllo su `familyMode` resta;
  - la configurazione iniziale dello store passa da `familyMode: false` a `ageBand: 14`.
- [ ] Run: `npm run test:core`. Expected: PASS.

### Task 3: Filtro, distribuzione e selettore nel Setup

**Files:**
- Modify: `src/utils/pickWordPair.ts`, in `PairFilter` e `isPairAllowed`
- Modify: `src/store/gameStore.ts`, in `startGame`
- Modify: `src/store/types.ts`, che perde `notForFamily`; `WordPairEntry` diventa `type WordPairEntry = WordPair`
- Modify: `src/data/wordPairs.ts`, togliendo ogni `notForFamily: true` e il commento in testa
- Modify: `src/constants/gameConfig.ts`
- Modify: `src/components/CategoriesOverlay.tsx`
- Modify: `src/screens/SetupScreen.tsx`
- Test: `tests/pairMemory.test.mjs`

**Interfaces:**
- Consumes: `getWordsForAge` (Task 1), `getAgeBand` (Task 2).
- Produces:
  - `PairFilter { needsTriple: boolean; ageBand: AgeBand; excludedCategories: readonly string[] }`.
  - `AGE_BAND_OPTIONS: { value: AgeBand; label: string; description: string }[]` in `gameConfig.ts`.
  - Le props di `CategoriesOverlay` perdono `familyMode`, `familyExcludedCount` e `onToggleFamily`, e prendono `ageBand: AgeBand` e `onChangeAgeBand: (ageBand: AgeBand) => void`.

- [ ] Fare gli screenshot del prima: Setup e pannello Categorie, dev server `vite-dev`, viewport 375×812.
- [ ] Aggiornare `tests/pairMemory.test.mjs`:
  - `ALL` diventa `{ needsTriple: false, ageBand: 14, excludedCategories: [] }` e il mazzo di prova perde `notForFamily`.
  - `the age band and the third word filter combine` sostituisce il test Famiglia. Per Zanzara / Mosca / Tafano:
    - fascia 6 con una Talpa → ammessa;
    - fascia 6 con `needsTriple` → non ammessa;
    - fascia 14 con `needsTriple` → ammessa.
    - Sorbetto / Limoncello a 6 → non ammessa.
  - `with the real list, every band deals enough words` sostituisce il test sul mazzo Famiglia con più Talpe. Per le fasce 6, 10 e 14, con e senza `needsTriple`, ogni voce ammessa ha abbastanza parole, e ogni categoria di `getWordCategories(wordPairs)` ha almeno una voce ammessa.
  - `the memory keeps the whole entry when the band drops a word`: `pickWordPair([Zanzara/Mosca/Tafano], [], ageBand 6)` dà `seenKeys` uguale a `['mosca|tafano|zanzara']`.
  - `changing band starts the smaller deck over`:
    - la memoria contiene tutte le voci a 6 del mazzo di prova, più per ultima una voce che esiste solo a 14;
    - a 6 esce una voce a 6 diversa dall'ultima a 6 giocata;
    - la chiave della voce a 14 resta in memoria.
- [ ] Run: `npm run test:core`. Expected: FAIL.
- [ ] Implementare la logica:
  - `isPairAllowed` tiene il controllo sulle categorie e poi verifica `getWordsForAge(pair, filter.ageBand).length >= (filter.needsTriple ? 3 : 2)`;
  - `startGame` usa `ageBand: getAgeBand(config)` nel filtro e distribuisce `shuffle(getWordsForAge(raw, ageBand))`; `wordC` resta `undefined` quando le parole sono 2;
  - togliere `notForFamily` da tipi e dati.
- [ ] Implementare il Setup:
  - `const [ageBand, setAgeBand] = useState(() => getAgeBand(config))`, con lo stesso commento sulla scelta di casa;
  - il filtro del `deck` e le sue dipendenze;
  - `nextConfig` scrive `ageBand` invece di `familyMode`;
  - togliere `FAMILY_EXCLUDED_COUNT`;
  - l'etichetta sotto la riga Categorie compare quando `ageBand < 14`;
  - nel commento di `getInitialSetup`, «Family mode» diventa «age band».
- [ ] Implementare il pannello. In cima, al posto dell'interruttore:
  - il titolo «Età del più giovane»;
  - tre pulsanti in fila dentro `role="radiogroup"`, ciascuno `role="radio"` con `aria-checked`; quello scelto ha lo stile di oggi dell'interruttore acceso (`border-teal-300/45 bg-teal-500/20`);
  - sotto, la descrizione della fascia scelta.
  - Nel commento di `CategoryOption.count`, «Family mode» diventa «age band».
  - Testi di partenza in `AGE_BAND_OPTIONS`, che Maurizio conferma dopo il prima e dopo:
    - 6+: «Parole semplici, facili da leggere da soli»
    - 10+: «Anche parole più difficili, niente alcol, morte e azzardo»
    - 14+: «Tutte le parole, anche alcol, morte e azzardo»
- [ ] Run: `npm run test:core` e `npm run build`. Expected: PASS. In più `grep -rn "notForFamily" src tests` non trova niente, e `familyMode` compare solo in `types.ts`, `getAgeBand`, `isGameConfig` e nei test dei salvataggi.
- [ ] Prima e dopo nel pannello Anteprima a 375×812: pannello a 6+, 10+ e 14+, e Setup con l'etichetta. Poi una partita di prova a 6+ con 2 Talpe: ogni giocatore riceve una parola della fascia. Aspettare l'ok di Maurizio su testi e aspetto.

### Task 4: Testi e documentazione

**Files:**
- Modify: `README.md`, nella riga «Prepara la partita» e nei paragrafi Modalità Famiglia e Categorie
- Modify: `src/components/Tutorial.tsx`, nella scheda «Le parole»
- Modify: `AGENTS.md`, nella sezione «Dati Parole»

- [ ] README e tutorial: la Modalità Famiglia diventa l'età del più giovane, con le tre fasce e cosa contengono, e la scelta salvata con l'ultimo gruppo.
- [ ] Aggiungere in `AGENTS.md`, sezione «Dati Parole»: «Ogni parola nuova va aggiunta anche in `src/data/wordAges.ts` con la sua età (6, 10 o 14): un test fallisce se manca.»
- [ ] Run: `npm run test:core` e `npm run build`. Expected: PASS. `grep -rn "Famiglia" README.md src` non trova più la modalità.
- [ ] Chiedere a Maurizio se fare il commit.
