# Scheda Play Store

Materiale della scheda di Camaleonte su Google Play, rifatto il 4 dicembre 2026
con il design della 1.3.1 più le PR #39–#42. Il 17 dicembre 2026, con la 1.7.0,
sono stati rifatti gli screenshot 4–8 e la descrizione (Custodi al posto dei Civili,
nuovi punti, testi dei ruoli speciali, sette categorie e fasce d'età). Il 19 dicembre,
con la 1.8.0, i Custodi sono diventati Segugi (il cane al posto del pappagallo):
rifatti gli screenshot 5–8 e la descrizione; 2–4 non mostrano ruoli e restano.
Avatar del Segugio poi ritagliato un po' più largo, stessa inclinazione (1.8.0, build 29).

## Testi

Descrizione breve: «Gioco di bluff e deduzione: 3-12 giocatori, un solo dispositivo,
anche offline.» La descrizione completa è in `descrizione.txt`, da incollare così
com'è in Play Console › Schede dello Store › Scheda dello Store predefinita.

## Icona

L'icona della scheda non arriva dall'app: Google Play mostra solo quella caricata a
mano in Play Console › Schede dello Store › Scheda dello Store predefinita › Icona app. Il file è
`public/icons/icon-maskable-512.png` (512×512, quadrato pieno senza trasparenza: gli
angoli tondi li aggiunge Play). Ogni volta che cambia l'icona dell'app va ricaricato lì.

## Screenshot

`screenshots/`: 8 immagini 1080×1920, PNG senza trasparenza, per telefono e tablet.
Ognuna ha una didascalia sopra la schermata del gioco:

1. Basta un telefono · Da 3 a 12 giocatori, anche senza connessione
2. Ognuno scopre la sua parola · Il telefono passa di mano e nessuno vede la carta degli altri
3. Uno di voi non ce l'ha · Il Camaleonte non conosce la parola e deve bluffare
4. Un indizio a testa, poi si vota · Chi prende più voti esce dal gioco
5. L'ultima carta del Camaleonte · Se viene eliminato può ancora vincere indovinando la parola
6. Punti a ogni manche · La classifica tiene il conto fino alla fine della partita
7. Sei ruoli speciali · Oracolo, Riccio, Duellanti, Buffone, Eterno, Romeo e Giulietta
8. Parole per ogni età · Fasce 6+, 10+ e 14+ e sette categorie da scegliere

## Video

`video/camaleonte-promo.mp4`: 35 secondi, verticale 1080×1920, H.264, senza audio.
Una partita guidata (parola Pizza, Talpa con Focaccia) dalla Home a «Il Camaleonte
vince!», con le stesse didascalie e il logo in chiusura. Su Google Play va come link
YouTube: video pubblico e senza pubblicità.

Le schermate sono state catturate con Playwright dal gioco in `npm run dev`
(viewport 390×844), con ruoli e parole fissati tramite lo store per avere scatti
ripetibili. Gli screenshot 4–8 del 17 dicembre (5–8 rifatti il 19) sono catturati a 390×821 con
densità 2 e incollati nella cornice di quelli vecchi: didascalie e telefono restano
uguali, cambia solo la schermata dentro. Il numero 8 mostra la Nuova partita, dove
ora si sceglie l'età.
