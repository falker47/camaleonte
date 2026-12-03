import naturaImage from '../assets/categories/natura.webp'
import oggettiImage from '../assets/categories/oggetti.webp'
import intrattenimentoImage from '../assets/categories/intrattenimento.webp'
import luoghiImage from '../assets/categories/luoghi.webp'
import personeImage from '../assets/categories/persone.webp'
import ciboImage from '../assets/categories/cibo.webp'
import concettiImage from '../assets/categories/concetti.webp'

export interface WordCategoryInfo {
  name: string
  description: string
  /** Backdrop behind the category in Setup: its own palette, already blurred. */
  image?: string
}

/**
 * How Setup shows the word categories, in this order. A category of the word
 * list that is missing here still appears, after these, without a description.
 */
export const WORD_CATEGORY_INFO: readonly WordCategoryInfo[] = [
  { name: 'Natura', description: 'Animali, piante, meteo, spazio', image: naturaImage },
  { name: 'Oggetti', description: 'Casa, vestiti, attrezzi, tecnologia', image: oggettiImage },
  { name: 'Intrattenimento', description: 'Film, fiabe, sport, giochi, feste', image: intrattenimentoImage },
  { name: 'Luoghi', description: 'Città, paesi, edifici, trasporti', image: luoghiImage },
  { name: 'Persone', description: 'Mestieri, personaggi famosi, famiglia, parti del corpo', image: personeImage },
  { name: 'Cibo', description: 'Piatti, ingredienti e bevande', image: ciboImage },
  { name: 'Concetti', description: 'Emozioni, colori, azioni', image: concettiImage },
]
