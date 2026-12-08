import { useEffect, useRef } from 'react'

// Open overlays, most recent last: the back button closes the top one first.
const closeHandlers: Array<() => void> = []
const changeListeners = new Set<() => void>()

/** Calls `listener` after an overlay opens or closes. Returns the unsubscribe function. */
export function onOverlaysChange(listener: () => void): () => void {
  changeListeners.add(listener)
  return () => { changeListeners.delete(listener) }
}

function notifyChange() {
  changeListeners.forEach(listener => listener())
}

export function hasOpenOverlay(): boolean {
  return closeHandlers.length > 0
}

/** Closes the most recently opened overlay. Returns false when none is open. */
export function closeTopOverlay(): boolean {
  const close = closeHandlers[closeHandlers.length - 1]
  if (!close) return false
  close()
  return true
}

/** While `active`, the Android/browser back button calls `onClose` instead of navigating. */
export function useBackClose(active: boolean, onClose: () => void) {
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (!active) return
    const handler = () => onCloseRef.current()
    closeHandlers.push(handler)
    notifyChange()
    return () => {
      const index = closeHandlers.lastIndexOf(handler)
      if (index !== -1) closeHandlers.splice(index, 1)
      notifyChange()
    }
  }, [active])
}
