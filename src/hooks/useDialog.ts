import { useEffect, useId, useRef } from 'react'
import { useBackClose } from './useBackClose'

/**
 * Modal dialog behaviour: back button and Esc close it, focus moves into the
 * dialog when it opens and returns to the previous element when it closes.
 * Put `ref` on the element with role="dialog" and `titleId` on its heading.
 */
export function useDialog<T extends HTMLElement = HTMLDivElement>(active: boolean, onClose: () => void) {
  useBackClose(active, onClose)
  const ref = useRef<T>(null)
  const titleId = useId()

  useEffect(() => {
    if (!active) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    ref.current?.focus({ preventScroll: true })
    return () => {
      if (previous?.isConnected) previous.focus({ preventScroll: true })
    }
  }, [active])

  return { ref, titleId }
}
