# Lobby nuova: età, Aiuto al Camaleonte e «Le nostre parole»

Design approvato da Maurizio il 10/12/2026, dopo il mockup (`.claude/preview/lobby-nuova`).
Disposizione della lobby e frequenza delle nostre parole decise da Maurizio
il 10/12/2026. Il resto è la proposta da approvare; le scelte di Claude
sono segnate.

## Perché

- Il pannello Categorie oggi tiene tre cose diverse: l'età del più giovane,
  l'interruttore «Aiuto al Camaleonte» (1.5.0) e le 7 categorie. Non ci sta
  senza scroll e nasconde due scelte che riguardano il gruppo, non il mazzo.
- Con 3-4 giocatori il gioco proponeva solo la Talpa. Maurizio vuole il
  Camaleonte (il gioco si chiama così), aiutato dalla categoria. Tabella e
  regola sono già fatte sul ramo `claude/ribilancia-pochi-giocatori-6295cb`
  (commit 3544a5d: `SUGGESTED_ROLES` 3-4 → `[1, 0]`,
  `getSuggestedCategoryHint(n)` vera fino a 4, README e tutorial). Manca il
  collegamento con la lobby.
- «Le nostre parole» è stata decisa l'08/12 e mai costruita: il gruppo
  scrive le sue voci, che diventano l'ottava categoria.

## Obiettivi, non obiettivi, cose da evitare

- Obiettivi:
  - età e Aiuto al Camaleonte visibili e cambiabili dalla lobby, senza
    aprire pannelli;
  - pannello Categorie con 8 categorie senza scroll su ogni telefono;
  - il gruppo può giocare con parole sue, salvate solo sul telefono.
- Non obiettivi:
  - cambiare i punti (la sessione del ribilanciamento li ha valutati: a 3
    giocatori un po' a favore del Camaleonte; si ritoccano solo se le
    partite lo mostrano);
  - condividere le parole tra telefoni, importarle o esportarle;
  - parole personalizzate con età o tema per voce.
- Da evitare:
  - lobby che scorre più di oggi a 360×640;
  - pulsanti sovrapposti o aree di tocco sotto 44 px senza una misura di
    mezzo (regola di Maurizio);
  - partite salvate o gruppi salvati che cambiano comportamento in modo
    inatteso;
  - una categoria vuota che blocca l'avvio o finisce nel mazzo.

## Vincoli

- Base: la lobby a tutto schermo ancora senza commit su master
  (`getPlayerGridLayout`, `byHeight`, `--stage-tall`), da tenere.
- Si unisce il ramo del ribilanciamento: README e tutorial dicono già che
  l'aiuto si accende da solo con 3-4 giocatori, quindi quel ramo entra
  solo insieme a questo lavoro.
- Il pannello Ruoli speciali senza scroll è in un'altra sessione
  (`claude/ruoli-speciali-senza-scroll-a9534e`, commit f4e9e11, solo
  `SpecialRolesOverlay.tsx`): il pannello Categorie usa lo stesso modo di
  dividere l'altezza, per restare gemello.
- Offline, un solo telefono, testi in italiano, verifica a 360×640 e
  412×915 (AGENTS.md). Commit solo quando lo chiede Maurizio.

## Strade considerate

**Dove mettere l'età**
- Nella riga «Giocatori», a destra: `PIÙ GIOVANE [6+][10+][14+]`.
  **Scelta (Maurizio).** Riguarda chi gioca e non aggiunge una riga.
- Riga a sé sotto la durata, con i tre gradini grandi di oggi: più chiara,
  ma circa 55 px in più, e a 360×640 la lobby scorre già da 7 giocatori.
- Nell'intestazione «Nuova partita»: stessa altezza, ma lontana dai
  giocatori.

**Dove mettere l'Aiuto al Camaleonte**
- Interruttore dentro il riquadro del Camaleonte. Prima scelta, scartata
  dopo la prova: «Aiuto: categoria» non si capiva.
- Riga a sé sotto i ruoli con la domanda per intero, «Il Camaleonte vede
  la categoria della parola?», e i pulsanti Sì / No. **Scelta (Maurizio,
  tra interruttore, spunta e riga).** È la più chiara; costa una riga, da
  recuperare nella revisione degli spazi della lobby.
- Nella riga «Ruoli», accanto ai conteggi: già piena.

**Dove scrivere «Le nostre parole»**
- Dentro il pannello Categorie, che passa a una seconda vista (elenco ed
  editor) con «‹ Categorie» per tornare. **Scelta.** Resta vicino alla
  categoria che riempie, nessuna schermata nuova da aggiungere al flusso.
- Schermata a sé (`Screen` nuova): più spazio per la tastiera, ma un
  passaggio in più e più cose da toccare (`SCREENS`, navigazione).
- Finestra sopra il pannello: due pannelli uno sull'altro, peggio su
  telefoni bassi.

## Lobby

```
← Nuova partita
[+ Aggiungi giocatore…             ⏎]
GIOCATORI (4)     PIÙ GIOVANE [6+][10+][14+]
[1. Anna      ✕][2. Bruno     ✕]
[3. Carla     ✕][4. Dario     ✕]
DURATA PARTITA                  4 manche
[ 1 giro ][ 2 giri ][ 3 giri ][ ∞ ]
RUOLI                3 civili · 1 camaleonte
┌ ● Il Camaleonte  ┐┌ ● La Talpa        ┐
│ Non ha la parola ││ Ha una parola     │
│ Aiuto: categoria◉││ diversa, non lo sa│
│    −  1  +       ││    −  0  +        │
└──────────────────┘└───────────────────┘
[⭐ Ruoli speciali ›][🗂️ Categorie 8/8 ›]
[          Inizia partita           ]
```

**Età (riga «Giocatori»)**
- Tre gettoni 6+, 10+, 14+ con i colori dei gradini di oggi (verde, ciano,
  viola: `AGE_STEPS`); quello scelto pieno, gli altri col solo bordo.
- Gettoni alti 28 px a 360×640 e 36 px da 900 px in su: a 360×640 la
  lobby di oggi con 4 giocatori non ha un pixel libero, quindi la misura è
  quella di mezzo (niente area di tocco sopra i campi dei giocatori). Lo
  spazio lo perde la griglia dei giocatori, che si adatta da sola: a
  412×915 con 4 giocatori i nomi passano da 24 a 21 px.
- Chi usa un lettore di schermo sente «Età del più giovane: 6 anni,
  bambini» ecc. Scelta della famiglia, non del gruppo: resta anche se i
  nomi cambiano (come oggi).

**Aiuto al Camaleonte (riga sotto i ruoli)**
- Riga di vetro come i riquadri dei ruoli: pallino del Camaleonte, «Il
  Camaleonte vede la categoria della parola?» e due pulsanti Sì / No alti
  come i gettoni dell'età. Il riquadro del Camaleonte tiene solo «Non ha
  la parola: bluffa!».
- Default: `getSuggestedCategoryHint(giocatori)`, cioè acceso fino a 4
  giocatori e spento da 5, finché il gruppo non lo tocca; da lì in poi
  resta com'è (come la durata). Un gruppo salvato riapre con la sua scelta;
  se era diversa dal suggerimento conta come scelta a mano.
- Con 0 Camaleonti la riga è grigia e non si tocca, ma tiene il valore.
- Lo stato passa dal negozio (`setCategoryHint`, chiamato dal pannello)
  alla lobby, come gli altri: entra in `GameConfig` all'avvio e si salva
  con l'ultimo gruppo, come oggi.

**Ruoli consigliati con gruppi salvati**
- Un gruppo di 3-4 salvato con 0 Camaleonti e 1 Talpa aveva il vecchio
  suggerimento, non una scelta: riapre con il nuovo (1 Camaleonte, 0
  Talpe) e senza l'avviso giallo dei valori cambiati.

**Pulsante Categorie**: niente più gettone dell'età (ora è in vista);
sotto il nome «Tutte attive» oppure «N di M attive». Una «Le nostre
parole» vuota non entra nei conti (M = 7 finché è vuota): così di default
si legge «Tutte attive». *(Scelta di Claude.)*

## Pannello Categorie

- Intestazione e «Conferma» come oggi; in mezzo solo le 8 categorie, una
  per riga come oggi, con le 8 righe che si dividono l'altezza disponibile
  (senza scroll da 360×640 in su; scorre solo se lo spazio manca davvero,
  per esempio in orizzontale). *(Rivisto dopo la prova: la griglia 2×4 è
  stata scartata, la lista a righe è più bella.)*
- Ogni riga: immagine della categoria, segno di spunta, nome, descrizione
  breve (1 riga sui telefoni bassi, fino a 2 su quelli alti) e numero di
  voci giocabili a destra. Spenta come oggi: colore attenuato.
- Lobby: «?» in alto a destra, come in Home, che apre «Come si gioca». Il
  passo «Parole su misura» mostra per ogni età cosa entra e cosa resta
  fuori.
- Regole di oggi invariate: almeno una categoria accesa, messaggio se
  spegnerne una lascerebbe il mazzo vuoto, conteggi secondo età e Talpe.
- Ottavo riquadro «Le nostre parole», con sfondo a sfumatura di un colore
  diverso da tutti gli altri (niente immagine nuova: per uno sfondo
  sfocato conta il colore).
  - Vuota: «Nessuna voce · tocca per scriverle»; il tocco apre l'editor e
    non la conta tra le accese.
  - Con voci: si accende e spegne come le altre; un pulsante «✎» nel suo
    angolo, separato dall'area che accende, apre l'editor. Le voci nuove la
    accendono.

## «Le nostre parole»

**Vista editor (nel pannello)**
- In alto «‹ Categorie», titolo «Le nostre parole» e numero di voci.
- Riga per aggiungere: tre campi «Parola 1», «Parola 2», «3ª (facoltativa)»
  e «Aggiungi». In cima, così la tastiera non la copre.
- Sotto, l'elenco delle voci (più recenti in alto), ognuna «Parola 1 ·
  Parola 2 · Parola 3» con ✕ per toglierla. Qui si scorre: è un elenco che
  cresce con le voci.
- Controlli prima di aggiungere: le prime due parole non vuote, al massimo
  30 caratteri ciascuna, parole diverse tra loro, voce non già presente
  (stesse parole in qualunque ordine). Solo lettere (anche accentate),
  spazi, apostrofi e trattini: la tastiera del tentativo ha solo lettere e
  spazio, quindi «Fiat 500» non si potrebbe indovinare; messaggio «Solo
  lettere: il Camaleonte deve poterla scrivere». *(Scelta di Claude.)* Il
  messaggio d'errore sta sotto la riga dei campi.
- Al massimo 100 voci.

**Regole di gioco**
- Escono con la stessa probabilità di ogni altra voce, nessuna precedenza.
  Chi vuole giocare solo le sue lascia accesa solo «Le nostre parole».
  *(Maurizio, 10/12. Scartate: le nostre prima delle altre; una manche su
  due.)*
- Valgono per ogni età: con 6+ o 10+ escono anche loro.
- Una voce con 2 parole serve con una Talpa; con 2 Talpe solo le voci con
  la 3ª parola (come le voci del gioco).
- Con l'aiuto acceso il Camaleonte legge «Categoria: Le nostre parole».
- Il tentativo del Camaleonte funziona come con le altre parole
  (maiuscole, accenti, articoli); le altre parole della stessa voce restano
  risposte sbagliate.
- Una voce tolta o cambiata non rompe una partita in corso: la partita ha
  già la sua coppia salvata.

**Dati**
- Salvate solo sul telefono, in una chiave a parte (`camaleonte.custom-words`
  con `Preferences`, come gli altri salvataggi), lette all'avvio. Della
  famiglia, non del gruppo: restano anche se cambiano i giocatori.
- Nel mazzo hanno categoria «Le nostre parole» e passano da
  `pickWordPair` come le altre, con la stessa memoria delle voci già
  uscite.

## Testi da aggiornare

README, tutorial (passo che dice «Nel setup scegli le categorie di parole e
l'età del più giovane»; dimostrazione `AgeSteps` da riusare o adattare),
note sull'aiuto «sempre lì» nel pannello Categorie (segnalate dalla
sessione del ribilanciamento).

## Lasciato a chi costruisce

- Misure esatte, colori della sfumatura dell'ottava categoria, testi brevi
  dei messaggi.
- Se il componente `AgeSteps` resta per il tutorial o diventa i gettoni.
- Dove leggere e salvare le parole nel negozio (`gameStore`) e nei test.
- Come includere le nostre parole tra le «parole del gioco» che il
  tentativo non scambia per errori di battitura (`gameStore.ts:78`).

## Verifica

`npm run build`, tutti i test (nuovi: parole personalizzate nel mazzo e
per ogni età, default dell'aiuto, gruppo salvato con il vecchio
suggerimento). A 360×640 e 412×915: lobby con 3, 6 e 12 giocatori, pannello
Categorie, editor con tastiera aperta. Prima/dopo nel pannello Anteprima
prima di chiedere un parere.
