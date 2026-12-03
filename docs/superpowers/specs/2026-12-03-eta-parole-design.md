# Fasce d'età per le parole di Camaleonte

Design approvato da Maurizio il 03/12/2026 alle 16:59. Nessun codice
scritto: piano e realizzazione dopo il merge dei branch indicati in
«Vincoli».

## Perché

Con i bambini oggi possono uscire parole che non conoscono o non sanno
descrivere (Karma, Confucio, Sommelier). La Modalità Famiglia toglie solo
i temi delicati (17 voci sul branch delle parole: morte, droghe, alcol,
azzardo), non le parole
difficili. In ogni manche le parole di una voce vengono mescolate e ognuna
può diventare la parola dei Civili, che il Camaleonte eliminato deve
indovinare: la difficoltà conta parola per parola, non solo per voce.

## Cosa si costruisce

Un'unica scelta, **l'età del giocatore più giovane**, con tre fasce
cumulative: ogni fascia contiene tutte le parole delle fasce prima.

| Fascia | Cosa entra |
|---|---|
| 6+ | parole facili, niente temi delicati |
| 10+ | in più le parole medie, ancora niente temi delicati |
| 14+ | tutte le parole, temi delicati compresi (il gioco di oggi senza Famiglia) |

La fascia sostituisce l'interruttore Modalità Famiglia, che sparisce.

## Obiettivi, non obiettivi, cose da evitare

- Obiettivo: giocare con bambini e ragazzi senza parole che non conoscono e
  senza temi delicati, con una sola scelta facile da capire.
- Non obiettivi:
  - categoria Piccante +18 (proposta e abbandonata da Maurizio il 03/12);
  - misurare quanto si somigliano le parole di una voce (Prosecco /
    Champagne): è un'altra difficoltà;
  - una modalità «solo parole difficili» per esperti;
  - cambiare il guess del Camaleonte (ortografia per i bambini).
- Da evitare:
  - un bambino che riceve una parola che non sa descrivere: è il fallimento
    che il lavoro deve impedire;
  - allargare il mazzo di nascosto quando il filtro non lascia voci (resta
    il comportamento attuale: `pickWordPair` restituisce `null`, il Setup
    lo spiega);
  - salvataggi vecchi che cambiano comportamento in modo inatteso;
  - parole nuove che entrano senza età senza che nessuno se ne accorga.

## Vincoli

- Offline, un solo telefono, nessun backend (AGENTS.md).
- Testi visibili in italiano.
- Va fatto **dopo** il merge di: branch delle parole
  (`claude/audit-triplette-parole-890c69`, 554 voci in 7 categorie), branch
  Categorie (`claude/categorie-partita-14d6af`, pannello Categorie con
  l'interruttore Famiglia) e PR #31 (voci escluse in Famiglia, in gran
  parte già presenti sul branch delle parole). Tutti e tre toccano la
  Modalità Famiglia, che questo lavoro sostituisce. L'elenco delle voci ex
  Famiglia da rivedere si prende dal risultato del merge, non dai numeri di
  questo documento.
- Commit solo quando lo chiede Maurizio, push solo con il suo ok.
- Modifiche visive mostrate come prima/dopo nel pannello Anteprima prima di
  chiedere un parere.

## Strade considerate

**Come assegnare il punteggio**
- Bozza di Claude con criteri scritti e revisione di Maurizio. **Scelta.**
  Veloce, copre nomi propri e cultura pop, criteri uguali per tutte le
  parole; resta un giudizio, quindi la revisione serve.
- Elenchi di frequenza (Vocabolario di base di De Mauro): oggettivi, ma
  non contengono nomi propri, marchi e parole composte, e una parola rara
  non è per forza difficile (Unicorno). Al massimo un controllo.
- Sì/no a mano per voce, come `notForFamily`: 554 decisioni, non distingue
  6 anni da 10, perde le triplette con una sola parola difficile.

**Dove salvarlo**
- File a parte parola → età, sul modello di `wordAliases.ts`. **Scelta.**
  Una decisione per parola, `wordPairs.ts` resta com'è.
- Un livello per voce in `wordPairs.ts`: perde il dettaglio per parola.
- Parole come oggetti `{ testo, età }` in `wordPairs.ts`: riscrive tutte le
  voci e tutto il codice che legge `wordA/wordB/wordC`.

**Come usarlo**
- Fasce d'età cumulative al posto della Famiglia. **Scelta di Maurizio.**
- Selettore di difficoltà separato accanto alla Famiglia: due comandi,
  scartato.
- Difficoltà dentro la Famiglia: mescola due cose, scartato.
- Escludere tutta la voce se una parola è fuori fascia: si perdono voci
  come Zanzara / Mosca / Tafano. Scartato a favore di escludere solo le
  parole fuori fascia (sotto).

**Rinuncia accettata:** con una sola scala non si possono più avere parole
difficili senza temi delicati (la Famiglia di oggi con il lessico da
adulti). Per ragazzi di 10-13 anni la fascia 10+ ci va vicino.

## Il design

### Età minima di ogni parola

Ogni parola ha un'età minima: 6, 10 o 14. È la più alta tra quanto è
difficile la parola e quanto è delicato il suo tema.

- **6:** un bambino di 6-7 anni la conosce, la sa descrivere **e la sa
  leggere da solo**: cose concrete e quotidiane, animali comuni, cibi,
  personaggi di cartoni e fiabe (Gatto, Pizza, Pioggia, Topolino). La
  lettura conta perché la parola è segreta: nessuno può leggerla al
  bambino. Le parole straniere difficili da leggere (Hamburger, Ketchup,
  Muffin) e le composte lunghe (Sciroppo d'acero, Zucchero filato) vanno
  almeno a 10. *(Deciso da Maurizio il 03/12.)*
- **10:** la conosce un ragazzo di 10-12 anni: lessico di scuola,
  geografia e storia di base, sport, tecnologia comune, emozioni comuni
  (Vulcano, Napoleone, Gelosia, Fotocopiatrice).
- **14:** lessico o cultura da adulti, concetti astratti, personaggi e
  marchi per adulti (Karma, Sommelier, Confucio, Notaio, Aliscafo), e
  **ogni parola di tema delicato**.

**Cosa è un tema delicato** *(deciso da Maurizio il 03/12)*: solo le cose
reali. Vanno a 14 per il tema: morte, guerra e violenza reali, dittatori,
disastri causati dall'uomo (Hiroshima, Chernobyl, Bomba atomica), alcol,
droghe, azzardo. Contano **solo per difficoltà**: mostri e creature di
fiabe e film (Fantasma, Zombie, Vampiro, Strega, Dracula), armi da fiaba
e d'avventura (Spada, Arco, Pugnale), calamità naturali (Terremoto,
Tsunami, Valanga), luoghi come Prigione o Manicomio, Esercito e militari.

Il campo `notForFamily` sparisce da tipi e dati. Le voci che oggi lo
hanno vengono riviste parola per parola: le parole delicate vanno a 14,
le altre prendono l'età per difficoltà (Russare e Dormire restano ai
bambini, Morire va a 14). Il test sull'elenco Famiglia viene sostituito da
uno che controlla che ogni parola di quelle voci sia stata rivista
(nessuna dimenticata).

### Dove sta il dato

File nuovo `src/data/wordAges.ts`:

- una tabella parola → età con **tutte** le parole dell'elenco, anche
  quelle a 14: aggiungere una parola senza età fa fallire un test, così la
  scelta è sempre esplicita;
- eccezioni per voce, per le poche parole che cambiano senso o difficoltà
  a seconda della voce (Scopa nella voce Briscola / Scopa / Rubamazzo,
  Sirena, Calcio, Rosa);
- se per un errore una parola non ha età durante il gioco, vale 14 (la
  scelta più sicura con i bambini).

Forma esatta delle chiavi (testo com'è scritto o normalizzato come in
`getPairKey`) e delle eccezioni: a chi costruisce.

### Il filtro e la distribuzione

- `PairFilter` perde `familyMode` e prende l'età della fascia.
- Una voce è ammessa se ha abbastanza parole entro la fascia: 2, oppure 3
  quando servono tre parole (più Talpe, come oggi `needsTriple`).
- `startGame` mescola e distribuisce **solo** le parole entro la fascia.
  Una tripletta con una sola parola fuori fascia si gioca come coppia
  (Zanzara / Mosca senza Tafano). La parola esclusa non va a nessuno e non
  entra nel controllo del guess del Camaleonte.
- La memoria delle voci già uscite resta sulla voce intera (`getPairKey`
  della voce originale), non sulla coppia ridotta.
- Restano come oggi: esclusione per categorie, nessun ripiego sul mazzo
  intero, il Setup che spiega quando non resta nessuna voce.

### Nel Setup

In cima al pannello Categorie, al posto dell'interruttore Modalità
Famiglia:

```
Età del più giovane
[  6+  ][ 10+ ][▶14+◀]          (scelta: 14+)
Tutte le parole, anche alcol, morte e azzardo
──────────────
Natura · Animali, piante, meteo, spazio    102 voci
…
```

- Una riga sotto il selettore descrive la fascia scelta.
- Il numero di voci di ogni categoria segue la fascia (già oggi i conteggi
  usano lo stesso filtro di `pickWordPair`).
- Sotto la riga Categorie del Setup, dove oggi c'è l'etichetta
  «👪 Modalità Famiglia», compare l'etichetta della fascia quando è 6+ o
  10+.
- Testi definitivi, stile del selettore e dell'etichetta: a chi costruisce,
  da mostrare a Maurizio come prima/dopo nell'Anteprima.

### Salvataggi

- `GameConfig` prende l'età della fascia; assente vale 14.
- Ultimo gruppo e partita salvata scritti prima di questa versione: Famiglia
  accesa → 10+, spenta o assente → 14+. Si legge ancora `familyMode` dei
  salvataggi vecchi, si scrive solo la fascia.
- Fascia di partenza per chi installa: 14+.

### Testi e documentazione

- README e tutorial: il paragrafo sulla Modalità Famiglia diventa quello
  sulle fasce d'età.
- AGENTS.md, sezione «Dati Parole»: le parole nuove vanno aggiunte anche in
  `wordAges.ts`.

## Il lavoro sui dati

1. Bozza di Claude: età per tutte le 1547 parole diverse (1632 posti
   parola in 554 voci), con i criteri sopra.
2. Pagina di revisione in locale (come quella dell'audit delle triplette):
   parole per categoria con la loro età, filtro per fascia, cambio dell'età
   con un clic, esportazione delle modifiche. Mostra anche quante voci
   restano per categoria a 6+ e 10+, con una e con più Talpe.
3. Maurizio rivede soprattutto le parole a 6 e quelle di confine; le sue
   modifiche entrano in `wordAges.ts`.

Se a 6+ una categoria resta con pochissime voci, si vede dai conteggi.
Aggiungere voci facili è un lavoro a parte, fuori da questo design.

## Lasciato a chi costruisce

- Forma delle chiavi e delle eccezioni in `wordAges.ts`.
- Nome del campo in `GameConfig` e del parametro di `PairFilter`.
- Testi definitivi e stile del selettore e dell'etichetta (con prima/dopo).
- Struttura e aspetto della pagina di revisione.
- Test: filtro con le età, distribuzione ridotta, migrazione dei
  salvataggi, copertura delle età, revisione delle voci ex Famiglia.
