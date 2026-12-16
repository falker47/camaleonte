import { byHeight } from '../utils/byHeight'

// Layout of the outcome screens (elimination, the Camaleonte's guess), shared so the two stay
// alike: compact on a 640px phone, roomier from 900px.
export const OUTCOME = {
  screen: { paddingBlock: byHeight(0.5, 1.5), gap: byHeight(0.75, 2) },
  hero: { gap: byHeight(0.375, 0.625) },
  button: { paddingBlock: byHeight(0.875, 1.25) },
  // Picture heights: the approved ones, or with two messages in the elimination card two thirds
  // of them on a 640px phone (so the busiest elimination fits), full size again from 900px.
  mascot: { normal: 'min(7rem,15vh)', busy: byHeight(4, 7) },
  face: { normal: 'min(6rem,13vh)', busy: byHeight(3.5, 6) },
}
