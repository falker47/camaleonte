/**
 * Google Play Games achievements (Android only).
 *
 * Each `id` is the one Play Console shows in Play Games Services > Achievements
 * (it starts with "Cg"). While an id is empty the achievement is still
 * recorded on the phone, and it is sent to Play Games at the first launch of a
 * build that has the id. Names and texts to type in Play Console are in
 * docs/play-games/checklist.md.
 */

export type AchievementKey =
  | 'siComincia'
  | 'colpoDiCoda'
  | 'talpaSmascherata'
  | 'cacciaGrossa'
  | 'mimetismoPerfetto'
  | 'aSuaInsaputa'
  | 'rideBeneChiRidePerPrimo'
  | 'eleganzaDelRiccio'
  | 'visioneDallAldila'
  | 'nellaBruttaENellaTragicaSorte'
  | 'chiedoSoddisfazione'
  | 'collezionistaDiRuoli'
  | 'tavolata'
  | 'finoAllUltimaManche'
  | 'ancoraUna'
  | 'veteranoDellaGiungla'

export interface AchievementDefinition {
  /** Play Console id; empty until the achievement exists there. */
  id: string
  /** Name in Play Console, to tell the ids apart. */
  name: string
  /** Incremental achievements only: steps to unlock it, as set in Play Console. */
  steps?: number
}

export const PLAY_GAMES_ACHIEVEMENTS: Record<AchievementKey, AchievementDefinition> = {
  siComincia: { id: 'CggI2pu5wVoQAhAO', name: 'Si comincia!' },
  colpoDiCoda: { id: 'CggI2pu5wVoQAhAH', name: 'Colpo di coda' },
  talpaSmascherata: { id: 'CggI2pu5wVoQAhAK', name: 'Talpa smascherata' },
  cacciaGrossa: { id: 'CggI2pu5wVoQAhAP', name: 'Caccia grossa' },
  mimetismoPerfetto: { id: 'CggI2pu5wVoQAhAQ', name: 'Mimetismo perfetto' },
  aSuaInsaputa: { id: 'CggI2pu5wVoQAhAL', name: 'A sua insaputa' },
  rideBeneChiRidePerPrimo: { id: 'CggI2pu5wVoQAhAE', name: 'Ride bene chi ride per primo' },
  eleganzaDelRiccio: { id: 'CggI2pu5wVoQAhAJ', name: 'L\'eleganza del Riccio' },
  visioneDallAldila: { id: 'CggI2pu5wVoQAhAF', name: 'Visione dall\'aldilà' },
  nellaBruttaENellaTragicaSorte: { id: 'CggI2pu5wVoQAhAB', name: 'Nella brutta e nella tragica sorte' },
  chiedoSoddisfazione: { id: 'CggI2pu5wVoQAhAG', name: 'Chiedo soddisfazione' },
  collezionistaDiRuoli: { id: 'CggI2pu5wVoQAhAN', name: 'Collezionista di ruoli', steps: 6 },
  tavolata: { id: 'CggI2pu5wVoQAhAC', name: 'Tavolata' },
  finoAllUltimaManche: { id: 'CggI2pu5wVoQAhAM', name: 'Fino all\'ultima manche' },
  ancoraUna: { id: 'CggI2pu5wVoQAhAI', name: 'Ancora una!', steps: 10 },
  veteranoDellaGiungla: { id: 'CggI2pu5wVoQAhAD', name: 'Veterano della giungla', steps: 50 },
}
