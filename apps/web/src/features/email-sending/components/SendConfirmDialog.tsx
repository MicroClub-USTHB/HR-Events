import { useRef, useEffect } from 'react'

interface Props {
  open: boolean
  recipientCount: number
  kind: string
  isPending: boolean
  onConfirm: () => void
  onCancel: () => void
}

export default function SendConfirmDialog({
  open,
  recipientCount,
  kind,
  isPending,
  onConfirm,
  onCancel,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const el = dialogRef.current
    if (!el) return
    if (open && !el.open) {
      el.showModal()
      // Focus the confirm button after opening
      requestAnimationFrame(() => confirmRef.current?.focus())
    } else if (!open && el.open) {
      el.close()
    }
  }, [open])

  // Handle Escape key via native dialog behavior (fires a cancel event)
  function handleCancel(e: React.SyntheticEvent) {
    e.preventDefault()
    onCancel()
  }

  // Prevent closing by clicking the backdrop while a mutation is in progress
  function handleBackdropClick(e: React.MouseEvent) {
    if (isPending) return
    if (e.target === dialogRef.current) {
      onCancel()
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
      aria-labelledby="send-confirm-title"
      className="m-auto max-w-md rounded-2xl border border-[var(--line)] bg-[var(--surface-strong)] p-0 text-[var(--sea-ink)] shadow-2xl backdrop:bg-[rgba(0,0,0,0.4)] backdrop:backdrop-blur-sm"
    >
      <div className="p-6">
        <h2 id="send-confirm-title" className="m-0 mb-2 text-lg font-bold">
          Confirm email send
        </h2>
        <p className="m-0 text-sm text-[var(--sea-ink-soft)]">
          You are about to send <strong>{kind}</strong> emails to{' '}
          <strong>{recipientCount}</strong> recipient{recipientCount !== 1 ? 's' : ''}.
          This action cannot be undone.
        </p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isPending}
            className="demo-button demo-button-secondary"
          >
            Cancel
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={onConfirm}
            disabled={isPending}
            className="demo-button"
            aria-busy={isPending}
          >
            {isPending ? (
              <>
                <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
                Sending…
              </>
            ) : (
              'Confirm & send'
            )}
          </button>
        </div>
      </div>
    </dialog>
  )
}
