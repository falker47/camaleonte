/**
 * Mappa di sinonimi accettati per il guess del Camaleonte.
 * Chiave: parola esattamente come appare in wordPairs.ts (case-sensitive).
 * Valore: lista di sinonimi accettabili.
 *
 * Non serve inserire singolari/plurali regolari: lo stemming italiano
 * in matchWord.ts li gestisce automaticamente.
 */
const WORD_ALIASES: Record<string, string[]> = {
  // Cibo
  'Maiale': ['Porco', 'Suino'],
  'Frullato': ['Smoothie'],
  'Frappè': ['Milkshake'],
  'Caffè': ['Espresso'],
  'Coca Cola': ['Coke'],
  'Tè': ['Thè', 'Tea'],
  'Gazzosa': ['Gassosa'],
  'Orzo': ['Caffè d\'orzo'],
  'Decaffeinato': ['Deca', 'Dek'],
  'Anguria': ['Cocomero'],
  'Hamburger': ['Burger'],
  'Patatine fritte': ['Patate fritte'],
  'Profiterol': ['Profiterole', 'Profiteroles'],
  'Cocco': ['Noce di cocco'],
  'Arancino': ['Arancina'],

  // Intrattenimento
  'Dinosauro': ['Dino'],
  'Lupo mannaro': ['Licantropo'],
  'Acchiapparella': ['Ce l\'hai', 'Chiapparello', 'Prendersi'],
  'Pianoforte': ['Piano'],
  'Calciobalilla': ['Biliardino', 'Calcetto', 'Calcio balilla'],
  'Ping pong': ['Tennis da tavolo', 'Tennistavolo'],
  'Pallavolo': ['Volley'],
  'Pugilato': ['Boxe'],
  'Basket': ['Pallacanestro'],
  'Pallanuoto': ['Waterpolo'],
  'Freccette': ['Darts'],
  'Badminton': ['Volano'],
  'Formula 1': ['Formula uno', 'F1'],
  'Calcio d\'angolo': ['Corner'],
  'Fuorigioco': ['Offside'],
  'Olimpiadi': ['Giochi olimpici'],
  'Videogioco': ['Videogame'],
  'Serie TV': ['Telefilm'],
  'Televisione': ['TV', 'Tele'],
  'Emoji': ['Emoticon', 'Faccina'],
  'Capitan America': ['Captain America', 'Cap'],
  'Spider Man': ['Uomo Ragno'],
  'Topolino': ['Mickey Mouse'],
  'Paperino': ['Donald Duck'],
  'Cenerentola': ['Cinderella'],
  'Biancaneve': ['Snow White'],
  'La bella addormentata': ['Sleeping Beauty'],
  'La Sirenetta': ['The Little Mermaid'],
  'Il re leone': ['The Lion King'],
  'Il libro della giungla': ['The Jungle Book'],
  'La bella e la bestia': ['Beauty and the Beast'],
  'Aladdin': ['Aladino'],
  'Babbo Natale': ['Santa Claus'],
  'James Bond': ['007', 'Agente 007'],
  'Rapunzel': ['Raperonzolo'],
  'Oceania': ['Moana'],
  'Star Wars': ['Guerre stellari'],

  // Luoghi
  'Bicicletta': ['Bici'],
  'Moto': ['Motocicletta'],
  'Automobile': ['Macchina', 'Auto'],
  'Auto': ['Macchina', 'Automobile'],
  'Autobus': ['Bus'],
  'Aereo': ['Aeroplano'],
  'Sottomarino': ['Sommergibile'],
  'Dirigibile': ['Zeppelin'],
  'Metro': ['Metropolitana'],
  'Camion dei pompieri': ['Autopompa'],
  'Auto della polizia': ['Macchina della polizia'],
  'Skilift': ['Sciovia'],
  'Risciò': ['Rickshaw'],
  'Londra': ['London'],
  'Parigi': ['Paris'],
  'Seul': ['Seoul'],
  'Philadelphia': ['Filadelfia'],

  // Natura
  'Polpo': ['Piovra'],
  'Topo': ['Ratto'],
  'Vacca': ['Mucca'],
  'Asino': ['Somaro', 'Ciuco'],
  'Scarafaggio': ['Blatta'],
  'Orangotango': ['Orango'],
  'Gambero': ['Gamberetto'],
  'Tsunami': ['Maremoto'],

  // Oggetti
  'Pantaloncini': ['Shorts'],
  'Lente d\'ingrandimento': ['Lente'],
  'Navigatore GPS': ['GPS', 'Navigatore'],
  'Climatizzatore': ['Condizionatore', 'Aria condizionata'],
  'Stampella': ['Gruccia', 'Stampelle'],
  'Sedia a rotelle': ['Carrozzina', 'Carrozzella'],
  'Frigorifero': ['Frigo'],
  'Termosifone': ['Calorifero', 'Radiatore'],
  'Lavastoviglie': ['Lavapiatti'],
  'Stuzzicadenti': ['Stecchino'],
  'Scolapasta': ['Colapasta'],
  'Bagnoschiuma': ['Docciaschiuma'],
  'Telecamera': ['Videocamera'],
  'Videocassetta': ['VHS', 'Cassetta'],
  'Smartphone': ['Cellulare', 'Telefonino'],
  'Computer': ['PC'],
  'Computer portatile': ['Portatile', 'Laptop'],
  'Email': ['Mail', 'Posta elettronica'],
  'Sms': ['Messaggio'],
  'Joystick': ['Joypad', 'Controller'],
  'Chiavetta USB': ['USB', 'Pennetta', 'Pendrive'],
  'Hard disk': ['Disco rigido'],
  'Altoparlante': ['Cassa'],

  // Persone
  'Sbornia': ['Sbronza', 'Ubriacatura'],
  'Scoreggia': ['Peto'],
  'Brufolo': ['Foruncolo'],
  'Ubriaco': ['Sbronzo', 'Brillo'],
  'Pazzo': ['Matto'],
  'Dottore': ['Medico'],
  'Cuoco': ['Chef'],
  'Pompiere': ['Vigile del fuoco'],
  'Professore': ['Professoressa', 'Prof'],
  'Guardia del corpo': ['Bodyguard'],
  'Babysitter': ['Tata'],
  'Hostess': ['Assistente di volo'],
  'DJ': ['Deejay', 'Disc jockey'],
  'Leonardo Dicaprio': ['Di Caprio'],
  'Napoleone': ['Bonaparte'],
  'Dante': ['Alighieri'],
  'Galileo': ['Galilei'],
  'Gandhi': ['Ghandi'],
}

export function getAliases(word: string): string[] | undefined {
  return WORD_ALIASES[word]
}

/** Words that have aliases (used by the data tests). */
export function getAliasedWords(): string[] {
  return Object.keys(WORD_ALIASES)
}
