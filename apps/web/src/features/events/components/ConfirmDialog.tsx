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
  onOpenChange: (open: boolean) => void
  title: string
  /** Names what will be lost, so the member knows what they confirm. */
  description: string
  confirmLabel: string
  onConfirm: () => void
  /** While true the action button waits; the caller closes the dialog once the action succeeded. */
  isPending?: boolean
  /** Why the last attempt failed; the dialog stays open so the member can retry or cancel. */
  error?: string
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
}: ConfirmDialogProps) {
  return (
    <McAlertDialog open={open} onOpenChange={onOpenChange}>
      <McAlertDialogContent>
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
          <McAlertDialogCancel className="min-h-11">Cancel</McAlertDialogCancel>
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
