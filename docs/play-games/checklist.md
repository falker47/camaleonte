# Obiettivi Play Giochi: checklist per Play Console

Il codice è pronto ma Play Giochi resta spento finché mancano gli ID: l'app
funziona come oggi e salva gli obiettivi sul telefono. Quando arrivano gli ID,
al primo avvio della nuova versione invia a Play Giochi tutto quello che il
telefono ha già guadagnato.

Icone 512×512: `docs/play-games/icons/` (anteprima con testi:
`docs/play-games/achievements.html`). I nomi dei menu possono cambiare un po'
nell'interfaccia italiana: tra parentesi c'è quello inglese.

## 1. Attiva Play Games Services

1. Play Console → Camaleonte → **Aumenta gli utenti › Play Games Services ›
   Configurazione e gestione › Configurazione** (*Grow users › Play Games
   Services › Setup and management › Configuration*).
2. «Il gioco usa già le API Google?» → **No** → crea un nuovo progetto Play
   Games Services chiamato `Camaleonte`.
3. **Proprietà**: nome visualizzato `Camaleonte`, descrizione breve del gioco,
   categoria *Party* o *Giochi di parole*, lingua predefinita **Italiano**.
   Salva.

## 2. Credenziali (chiave di firma)

1. Nella pagina Configurazione → **Credenziali › Aggiungi credenziale** →
   tipo **Android**.
2. Se te lo chiede, configura prima la **schermata di consenso OAuth** in
   Google Cloud (tipo *Esterno*, nome app `Camaleonte`, email di supporto
   `falker.dev@gmail.com`), poi torna a Play Console.
3. In **Autorizzazione** crea il client OAuth Android con:
   - nome pacchetto: `com.falker.camaleonte`
   - SHA-1: quello della **chiave di firma dell'app** (Play App Signing), in
     **Test e release › Integrità dell'app › Firma dell'app** (*App integrity ›
     App signing*). Di solito Play Console lo propone da sola.
4. Lascia spenta la protezione anti-pirateria. Salva.

Serve solo questa credenziale se provi l'app installandola da Play (anche dal
test interno). Per provare una build firmata in locale aggiungi una seconda
credenziale con lo SHA-1 della chiave di caricamento, che vedi nella stessa
pagina.

## 3. Crea i 16 obiettivi

**Obiettivi › Aggiungi obiettivo**, nell'ordine della tabella. Per ognuno:
nome, descrizione, icona, punti; spunta *Obiettivo incrementale* e i passi dove
indicato; stato iniziale *Nascosto* dove indicato, altrimenti *Visibile*.
Totale: 695 punti su 1000.

| # | Nome | Descrizione | Tipo | Stato | Punti | Icona |
|---|---|---|---|---|---|---|
| 1 | Si comincia! | Completa la prima manche. | normale | visibile | 10 | `01-siComincia.png` |
| 2 | Colpo di coda | Un Camaleonte eliminato indovina la parola dei Civili. | normale | visibile | 50 | `02-colpoDiCoda.png` |
| 3 | Talpa smascherata | Il gruppo elimina una Talpa al voto. | normale | visibile | 20 | `03-talpaSmascherata.png` |
| 4 | Caccia grossa | I Civili vincono e nessun Camaleonte indovina la parola. | normale | visibile | 30 | `04-cacciaGrossa.png` |
| 5 | Mimetismo perfetto | Un Camaleonte arriva alla fine senza farsi scoprire. | normale | visibile | 50 | `05-mimetismoPerfetto.png` |
| 6 | A sua insaputa | Una Talpa vince senza sapere di essere un impostore. | normale | **nascosto** | 50 | `06-aSuaInsaputa.png` |
| 7 | Ride bene chi ride per primo | Il Buffone viene eliminato al primo turno e prende il bonus. | normale | **nascosto** | 50 | `07-rideBeneChiRidePerPrimo.png` |
| 8 | L'eleganza del Riccio | Il Riccio eliminato trascina con sé un altro giocatore. | normale | visibile | 30 | `08-eleganzaDelRiccio.png` |
| 9 | Visione dall'aldilà | L'Oracolo eliminato svela il ruolo di un giocatore. | normale | visibile | 30 | `09-visioneDallAldila.png` |
| 10 | Nella brutta e nella tragica sorte | Romeo e Giulietta escono di scena insieme. | normale | **nascosto** | 50 | `10-nellaBruttaENellaTragicaSorte.png` |
| 11 | Chiedo soddisfazione | Uno dei due Duellanti viene eliminato. | normale | visibile | 20 | `11-chiedoSoddisfazione.png` |
| 12 | Collezionista di ruoli | Completa una manche con ciascuno dei 6 ruoli speciali. | **incrementale, 6 passi** | visibile | 75 | `12-collezionistaDiRuoli.png` |
| 13 | Tavolata | Completa una manche con almeno 10 giocatori. | normale | visibile | 50 | `13-tavolata.png` |
| 14 | Fino all'ultima manche | Arriva alla classifica finale di una partita. | normale | visibile | 30 | `14-finoAllUltimaManche.png` |
| 15 | Ancora una! | Gioca 10 rivincite. | **incrementale, 10 passi** | visibile | 50 | `15-ancoraUna.png` |
| 16 | Veterano della giungla | Completa 50 manche. | **incrementale, 50 passi** | visibile | 100 | `16-veteranoDellaGiungla.png` |

I passi degli incrementali devono restare 6, 10 e 50: il codice conta così.

## 4. Tester

**Tester › Aggiungi tester**: il tuo account Google (quello del telefono). Fino
alla pubblicazione di Play Games Services solo i tester vedono gli obiettivi.

## 5. Copia gli ID

**Obiettivi › Ottieni risorse** (*Get resources*) → scheda **Android (XML)** →
copia tutto e incollalo in chat. Con quel testo:

- sostituisco `android/app/src/main/res/values/games-ids.xml` (contiene l'ID del
  progetto che accende Play Giochi);
- copio gli ID `CgkI…` in `src/constants/playGamesAchievements.ts`;
- aggiorno privacy e versione e preparo la build per il test interno.

## 6. Privacy e Sicurezza dei dati

Da fare nella stessa release che accende Play Giochi:

- **privacy.html**: oggi dice che l'app non usa account né servizi di terze
  parti. Testo che aggiungo, da approvare:
  > **Google Play Giochi (solo app Android).** Se sul telefono è attivo Google
  > Play Giochi, l'app invia a Google gli obiettivi sbloccati e i progressi
  > verso di essi, legati al profilo Play Giochi del proprietario del telefono.
  > Non vengono inviati i nomi dei giocatori, le parole o altri dati della
  > partita. Questi dati sono trattati secondo la privacy policy di Google e si
  > possono cancellare dal proprio profilo Play Giochi.
- **Contenuti dell'app › Sicurezza dei dati**: dichiara i dati raccolti da Play
  Games Services seguendo la guida di Google
  (<https://developer.android.com/games/pgs/data-collection>).
- **Pubblico di destinazione**: se include fasce sotto i 13 anni, verifica
  nelle Norme per le famiglie che Play Games Services sia ammesso.

## 7. Pubblica

**Play Games Services › Pubblicazione** (*Publishing*) → **Rivedi e pubblica**.
Puoi farlo dopo aver provato con il tuo account tester.

## 8. Prova

1. Installa dal test interno la versione con gli ID.
2. All'apertura compare il banner di accesso di Play Giochi.
3. Gioca una manche fino al risultato: si sbloccano *Si comincia!* e il primo
   passo di *Veterano della giungla*.
4. In Play Giochi › Camaleonte › Obiettivi trovi i progressi.

Se non sei collegato a Play Giochi o sei offline, il gioco non mostra errori:
gli obiettivi restano sul telefono e partono al primo avvio con accesso.
