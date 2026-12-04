/**
 * Google Play Games achievements (Android only).
 *
 * Each `id` is the one Play Console shows in Play Games Services > Achievements
 * (it starts with "CgkI"). While an id is empty the achievement is still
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
  siComincia: { id: '', name: 'Si comincia!' },
  colpoDiCoda: { id: '', name: 'Colpo di coda' },
  talpaSmascherata: { id: '', name: 'Talpa smascherata' },
  cacciaGrossa: { id: '', name: 'Caccia grossa' },
  mimetismoPerfetto: { id: '', name: 'Mimetismo perfetto' },
  aSuaInsaputa: { id: '', name: 'A sua insaputa' },
  rideBeneChiRidePerPrimo: { id: '', name: 'Ride bene chi ride per primo' },
  eleganzaDelRiccio: { id: '', name: 'L\'eleganza del Riccio' },
  visioneDallAldila: { id: '', name: 'Visione dall\'aldilà' },
  nellaBruttaENellaTragicaSorte: { id: '', name: 'Nella brutta e nella tragica sorte' },
  chiedoSoddisfazione: { id: '', name: 'Chiedo soddisfazione' },
  collezionistaDiRuoli: { id: '', name: 'Collezionista di ruoli', steps: 6 },
  tavolata: { id: '', name: 'Tavolata' },
  finoAllUltimaManche: { id: '', name: 'Fino all\'ultima manche' },
  ancoraUna: { id: '', name: 'Ancora una!', steps: 10 },
  veteranoDellaGiungla: { id: '', name: 'Veterano della giungla', steps: 50 },
}
