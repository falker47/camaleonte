/** A single buzz in ms, or a pattern of buzz and pause durations. */
export function vibrate(pattern: number | number[] = 15): void {
  try {
    navigator?.vibrate?.(pattern)
  } catch {
    // Silently fail on unsupported devices
  }
}
