import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'

/**
 * Draws an overlay as the last child of the app stage, so it covers the
 * in-game Ricomincia/Esci buttons too. Inside a screen it would stay below
 * them, because the screen transition creates its own stacking context.
 */
export default function StagePortal({ children }: { children: ReactNode }) {
  const stage = document.querySelector<HTMLElement>('.app-stage') ?? document.body
  return createPortal(children, stage)
}
