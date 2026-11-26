import type { ComponentProps } from 'react'
import {
  McAlertDialog,
  McAlertDialogCancel,
  McAlertDialogContent,
  McAlertDialogDescription,
  McAlertDialogFooter,
  McAlertDialogHeader,
  McAlertDialogTitle,
} from '@/shared/components/ui/mc-alert-dialog'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'

interface ConfirmDialogProps {
  open: boolean
  onOpenChange: NonNullable<
    ComponentProps<typeof McAlertDialog>['onOpenChange']
  >
  title: string
  /** Names what will be lost, so the member knows what they confirm. */
  description: string
  confirmLabel: string
  onConfirm: () => void
  /** While true the action button waits; the caller closes the dialog once the action succeeded. */
  isPending?: boolean
  /** Why the last attempt failed; the dialog stays open so the member can retry or cancel. */
  error?: string
  /** Where focus goes on close (Base UI `finalFocus`); by default back to the button that opened the dialog. */
  finalFocus?: ComponentProps<typeof McAlertDialogContent>['finalFocus']
}

// The confirmation every destructive action goes through (ui-mcoli guide).
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
  isPending = false,
  error,
  finalFocus,
}: ConfirmDialogProps) {
  return (
    // No closing while the action runs: the caller's success handling (toast, focus) would be lost.
    <McAlertDialog
      open={open}
      onOpenChange={(...args) => {
        if (!isPending) {
          onOpenChange(...args)
        }
      }}
    >
      <McAlertDialogContent finalFocus={finalFocus}>
        <McAlertDialogHeader>
          <McAlertDialogTitle>{title}</McAlertDialogTitle>
          <McAlertDialogDescription>{description}</McAlertDialogDescription>
        </McAlertDialogHeader>
        {error && (
          <McAlert
            variant="destructive"
            title="It did not work"
            description={error}
          />
        )}
        <McAlertDialogFooter className="m-0">
          <McAlertDialogCancel disabled={isPending} className="min-h-11">
            Cancel
          </McAlertDialogCancel>
          <McButton
            destructive
            disabled={isPending}
            onClick={onConfirm}
            className="min-h-11"
          >
            {isPending ? 'Working…' : confirmLabel}
          </McButton>
        </McAlertDialogFooter>
      </McAlertDialogContent>
    </McAlertDialog>
  )
}
