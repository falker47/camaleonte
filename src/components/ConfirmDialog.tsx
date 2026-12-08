import { useDialog } from '../hooks/useDialog'
import StagePortal from './StagePortal'

interface ConfirmDialogProps {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  cancelLabel?: string
  onConfirm: () => void
  onCancel: () => void
  variant?: 'danger' | 'warning' | 'camaleonte'
}

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Annulla',
  onConfirm,
  onCancel,
  variant = 'danger',
}: ConfirmDialogProps) {
  const { ref, titleId } = useDialog(open, onCancel)

  if (!open) return null

  const confirmClass = variant === 'camaleonte'
    ? 'bg-teal-500 hover:bg-teal-400 text-black'
    : variant === 'warning'
    ? 'bg-teal-500 hover:bg-teal-400 text-black'
    : 'bg-rose-600 hover:bg-rose-500 text-white'

  return (
    <StagePortal>
    <div className="absolute inset-0 z-50 bg-black/70 flex items-center justify-center px-6">
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={`${titleId}-description`}
        tabIndex={-1}
        className="rounded-3xl px-6 py-6 w-full max-w-xs flex flex-col gap-4 focus:outline-none bg-slate-950/95 border border-white/15 shadow-[0_20px_70px_rgba(0,0,0,0.55)]">
        <h3 id={titleId} className="text-white font-bold text-lg text-center">{title}</h3>
        <p id={`${titleId}-description`} className="text-slate-300 text-sm text-center">{description}</p>
        <button
          onClick={onConfirm}
          className={`w-full font-bold py-4 rounded-2xl transition-colors ${confirmClass}`}
        >
          {confirmLabel}
        </button>
        <button
          onClick={onCancel}
          className="w-full glass-button-secondary py-3 rounded-2xl transition-colors"
        >
          {cancelLabel}
        </button>
      </div>
    </div>
    </StagePortal>
  )
}
