import { useEffect, useState } from 'react'

const NOT_YET = Symbol('not-yet')

/**
 * False for a moment after mount and after every change of `key`. Buttons
 * that replace each other in the same spot check it, so a double tap does not
 * also press the next button (Sorteggia → Continua, Rispondo! → Continua).
 */
export function useSettled(key: unknown, ms = 400): boolean {
  const [settledKey, setSettledKey] = useState<unknown>(NOT_YET)

  useEffect(() => {
    const timer = setTimeout(() => setSettledKey(key), ms)
    return () => clearTimeout(timer)
  }, [key, ms])

  return Object.is(settledKey, key)
}
