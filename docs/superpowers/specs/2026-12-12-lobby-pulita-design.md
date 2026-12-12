# Lobby pulita: niente scritte fuori dai riquadri

Design breve, 12/12/2026, approvato da Maurizio con tre ritocchi (sotto,
«Ritocchi del 12/12»). Mockup: `.claude/preview/lobby-pulita/index.html`
(con `npm run dev`). Le decisioni di Maurizio sono segnate; il resto sono
scelte di Claude.

## Perché

Maurizio: «sono sovrastato da un sacco di testo che non so quanto serva».
Le etichette fuori dai riquadri («Giocatori (5)», «Più giovane», «Ruoli»,
«4 civili · 1 camaleonte») e le frasi sotto Camaleonte e Talpa affollano la
lobby; l'età, piccola accanto a «Giocatori», è troppo nascosta.

Corretti a parte (già fatto, senza commit): con la tastiera aperta i nomi si
rimpicciolivano (la tastiera contava come spazio mancante); il testo dei
riquadri dell'età non era centrato.

## Obiettivi, non obiettivi, cose da evitare

- Obiettivi: nessuna scritta fuori dai comandi; età ben visibile; ruoli letti
  a colpo d'occhio con le facce; i Civili si contano da soli.
- Non obiettivi: cambiare regole, punti, ruoli consigliati, pannelli Ruoli
  speciali e Categorie.
- Da evitare: scroll dove oggi non c'è (verifica a 360×640 e 412×915);
  elementi sovrapposti; righe che cambiano altezza quando compare
  «Consigliato»; nomi che calano con la tastiera aperta.

## Strade considerate

- **A · età al posto del titolo** «Nuova partita»: più elegante e più spazio
  ai nomi, ma «6+ 10+ 14+» senza parole si può leggere come numero di
  giocatori.
- **B · età come riga gemella della durata**, con «bambini / ragazzi /
  grandi» sotto i numeri. **Scelta (Maurizio):** «più funzionale».

## Com'è fatta

Dall'alto: intestazione com'è oggi (‹, «Nuova partita», ?) · nomi · età ·
durata · ruoli · domanda sulla categoria · Ruoli speciali e Categorie ·
Inizia partita.

- **Età:** riga come la durata, tre bottoni con 6+ / 10+ / 14+ nel loro
  colore e sotto «bambini», «ragazzi», «grandi» (da `AGE_BAND_OPTIONS`).
  Il selezionato si riempie del suo colore. Testo centrato sulle maiuscole.
- **Ruoli in una riga sola, senza nomi** (Maurizio): Civili · Camaleonte ·
  Talpa, ognuno con la faccia e il numero. Riquadri bassi, 44 px a 640 e
  52 da 900 (oggi circa 90).
  - **Civili** (Maurizio): nessun − e +, il numero è quello che resta e si
    muove quando cambiano Camaleonte e Talpa. Sostituisce «4 civili · 1
    camaleonte».
  - Camaleonte e Talpa: «− faccia numero +». Il tasto è alto quanto il
    riquadro, il cerchio visibile 28 px a 640 e 34 da 900. *Scelta di
    Claude.*
  - Il numero scorre quando cambia. *Scelta di Claude.*
  - Per chi legge lo schermo restano i nomi: «Camaleonte: uno in più»,
    «3 civili».
- **Fuori dai consigliati** (Maurizio: vedere il caso): sotto il riquadro
  cambiato compare «Consigliato: N» in ambra, nella stessa forma di
  «Consigliato» sotto la durata. Sta nello spazio sotto il riquadro, senza
  spostare niente. *Scelta di Claude.*
- **Domanda sulla categoria:** «Il Camaleonte vede la categoria?» con la
  faccia del Camaleonte al posto del pallino. *Scelta di Claude: il 10/12
  Maurizio aveva scelto la frase con «della parola»; la tolgo per stare su
  una riga, da confermare.*
- **Ruoli speciali e Categorie:** la seconda riga solo quando c'è qualcosa
  da dire (le emoji dei ruoli attivi, «N di 8 attive»); «Nessuno attivo» e
  «Tutte attive» spariscono. *Scelta di Claude.*

## Ritocchi del 12/12 (Maurizio, dopo il mockup)

- **Età più bassa:** «troppo grossa in altezza». Numero e parola sulla
  stessa riga («10+ ragazzi»), riga alta come un bottone solo (circa 36 px
  a 640, 44 da 900) invece di due righe.
- **Ruoli speciali e Categorie più grandi**, «almeno i testi e le icone»:
  icona circa 24 px a 640 e 30 da 900, titolo 16-18 px, riquadro un po' più
  alto.
- **«Nuova partita» centrato** in verticale con ‹ e ?: il titolo si
  centra sulle maiuscole, come i numeri dell'età.
- Ruoli speciali e Categorie senza la freccetta ›, perché a 360 px
  «Ruoli speciali» a 16 px non ci stava; icona e titolo partono da sinistra,
  con le due icone in colonna (centrati, «Categorie» sembrava spostato:
  Maurizio).
- Domanda sulla categoria: resta «Il Camaleonte vede la categoria?»
  (Maurizio ha approvato il design senza chiedere «della parola»).

## Cosa cambia nel codice

- `SetupScreen`: via le intestazioni e `RoleCounts`; riga età; `RoleCounter`
  sostituito dalla riga dei ruoli; `HintChoice` con la frase corta e la
  faccia; pulsanti dei menu con la seconda riga solo se serve; un `Gap` in
  più nel conto (`LOBBY_GAPS`).
- `AgeChips` diventa la riga dell'età; il tutorial la mostra uguale
  (`demo`) e il suo testo dice «sotto i giocatori» invece di «accanto a
  «Giocatori»».
- La faccia dei Civili, oggi solo nel tutorial (`CivileAvatar`), passa in un
  componente condiviso.
- README (righe su età e domanda sulla categoria) allineato.

## Verifica

`npm run build` e test; lobby a 360×640, 375×667, 393×852 e 412×915 con 3,
5, 8 e 12 giocatori: niente scroll dove oggi non c'è, nessuna
sovrapposizione (stacco di «Consigliato» ≥ 0), nomi fermi con la tastiera
aperta; prima/dopo nel pannello Anteprima.
