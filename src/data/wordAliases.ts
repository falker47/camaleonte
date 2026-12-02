/**
 * Mappa di sinonimi accettati per il guess del Camaleonte.
 * Chiave: parola esattamente come appare in wordPairs.ts (case-sensitive).
 * Valore: lista di sinonimi accettabili.
 *
 * Non serve inserire singolari/plurali regolari: lo stemming italiano
 * in matchWord.ts li gestisce automaticamente.
 */
const WORD_ALIASES: Record<string, string[]> = {
  // Animali
  'Polpo': ['Piovra'],
  'Topo': ['Ratto'],
  'Vacca': ['Mucca'],
  'Maiale': ['Porco', 'Suino'],
  'Asino': ['Somaro', 'Ciuco'],
  'Scarafaggio': ['Blatta'],
  'Orangotango': ['Orango'],
  'Gambero': ['Gamberetto'],
  'Dinosauro': ['Dino'],

  // Bevande
  'Frullato': ['Smoothie'],
  'Frappè': ['Milkshake'],
  'Caffè': ['Espresso'],
  'Coca Cola': ['Coke'],

  // Cibo
  'Anguria': ['Cocomero'],
  'Hamburger': ['Burger'],
  'Patatine fritte': ['Patate fritte'],
  'Profiterol': ['Profiterole', 'Profiteroles'],

  // Concetti
  'Sbornia': ['Sbronza', 'Ubriacatura'],
  'Scoreggia': ['Peto'],
  'Brufolo': ['Foruncolo'],
  'Ubriaco': ['Sbronzo', 'Brillo'],
  'Pazzo': ['Matto'],
  'Lupo mannaro': ['Licantropo'],

  // Oggetti
  'Lente d\'ingrandimento': ['Lente'],
  'Navigatore GPS': ['GPS', 'Navigatore'],
  'Climatizzatore': ['Condizionatore', 'Aria condizionata'],
  'Stampella': ['Gruccia', 'Stampelle'],
  'Sedia a Rotelle': ['Carrozzina', 'Carrozzella'],
  'Frigorifero': ['Frigo'],
  'Termosifone': ['Calorifero', 'Radiatore'],
  'Lavastoviglie': ['Lavapiatti'],
  'Stuzzicadenti': ['Stecchino'],
  'Scolapasta': ['Colapasta'],
  'Bagnoschiuma': ['Docciaschiuma'],
  'Telecamera': ['Videocamera'],
  'Videocassetta': ['VHS', 'Cassetta'],

  // Professioni
  'Dottore': ['Medico'],
  'Cuoco': ['Chef'],

  // Sport
  'Calciobalilla': ['Biliardino', 'Calcetto', 'Calcio balilla'],
  'Ping Pong': ['Tennis da tavolo', 'Tennistavolo'],
  'Pallavolo': ['Volley'],
  'Pugilato': ['Boxe'],
  'Basket': ['Pallacanestro'],
  'Pallanuoto': ['Waterpolo'],
  'Freccette': ['Darts'],

  // Tecnologia
  'Smartphone': ['Cellulare', 'Telefonino'],
  'Computer': ['PC'],
  'Computer portatile': ['Portatile', 'Laptop'],
  'Videogioco': ['Videogame'],
  'Serie Tv': ['Telefilm'],
  'Televisione': ['TV', 'Tele'],
  'Email': ['Mail', 'Posta elettronica'],
  'Sms': ['Messaggio'],

  // Trasporti
  'Bicicletta': ['Bici'],
  'Moto': ['Motocicletta'],
  'Automobile': ['Macchina', 'Auto'],
  'Auto': ['Macchina', 'Automobile'],
  'Autobus': ['Bus'],
  'Aereo': ['Aeroplano'],
  'Sottomarino': ['Sommergibile'],
  'Dirigibile': ['Zeppelin'],
  'Metro': ['Metropolitana'],

  // Nomi Propri
  'Capitan America': ['Captain America', 'Cap'],
  'Spider Man': ['Uomo Ragno'],
  'Topolino': ['Mickey Mouse'],
  'Paperino': ['Donald Duck'],
  'Cenerentola': ['Cinderella'],
  'Biancaneve': ['Snow White'],
  'La Bella Addormentata': ['Sleeping Beauty'],
  'La Sirenetta': ['The Little Mermaid'],
  'Il Re Leone': ['The Lion King'],
  'Il Libro Della Giungla': ['The Jungle Book'],
  'La Bella e la Bestia': ['Beauty and the Beast'],
  'Aladdin': ['Aladino'],
  'Babbo Natale': ['Santa Claus'],
  'James Bond': ['007', 'Agente 007'],
  'Leonardo Dicaprio': ['Di Caprio'],
  'Napoleone': ['Bonaparte'],
  'Dante': ['Alighieri'],
  'Galileo': ['Galilei'],
  'Londra': ['London'],
  'Parigi': ['Paris'],
}

export function getAliases(word: string): string[] | undefined {
  return WORD_ALIASES[word]
}

/** Words that have aliases (used by the data tests). */
export function getAliasedWords(): string[] {
  return Object.keys(WORD_ALIASES)
}
