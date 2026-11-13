import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { McButton } from '@/shared/components/ui/mc-button'
import {
  McDialog,
  McDialogClose,
  McDialogContent,
  McDialogDescription,
  McDialogFooter,
  McDialogHeader,
  McDialogTitle,
} from '@/shared/components/ui/mc-dialog'
import { toCheckinErrorMessage } from '../api/mappers'
import { useReissueCode } from '../api/mutations'
import { formatDateTime } from '../lib/format'
import type { Attendance } from '../types'

interface ReissueCodeDialogProps {
  eventId: string
  /** The row whose code is being replaced; undefined closes the dialog. */
  row: Attendance | undefined
  onClose: () => void
}

// Two steps: confirm (the old code stops working at once), then show the new code for HR to show or send.
export function ReissueCodeDialog({
  eventId,
  row,
  onClose,
}: ReissueCodeDialogProps) {
  const reissue = useReissueCode(eventId)

  function close() {
    reissue.reset()
    onClose()
  }

  const issued = reissue.isSuccess ? reissue.data : undefined
  const name = row?.person.name ?? ''

  return (
    <>
      <ConfirmDialog
        open={row !== undefined && !reissue.isSuccess}
        onOpenChange={(open) => {
          if (!open) {
            close()
          }
        }}
        title={`Reissue the code of ${name}?`}
        description="Their current QR code stops working at once. Their arrival, if any, is kept."
        confirmLabel="Reissue code"
        onConfirm={() => {
          if (row) {
            reissue.mutate(row.eventPersonId)
          }
        }}
        isPending={reissue.isPending}
        error={
          reissue.isError ? toCheckinErrorMessage(reissue.error) : undefined
        }
      />

      <McDialog
        open={row !== undefined && reissue.isSuccess}
        onOpenChange={(open) => {
          if (!open) {
            close()
          }
        }}
      >
        <McDialogContent className="w-[min(26rem,calc(100%-2rem))]">
          <McDialogHeader>
            <McDialogTitle>New code for {name}</McDialogTitle>
            <McDialogDescription>
              The old code no longer works. Show this one to the person or send
              it to them.
            </McDialogDescription>
          </McDialogHeader>
          {issued ? (
            <figure className="flex flex-col items-center gap-2">
              <img
                src={issued.qrImage}
                alt={`Check-in QR code of ${name}`}
                width={240}
                height={240}
                className="rounded-md bg-background"
              />
              <figcaption className="paragraph-sm text-muted-foreground">
                Issued {formatDateTime(issued.issuedAt)}
              </figcaption>
            </figure>
          ) : (
            <p role="alert" className="paragraph-md text-destructive">
              The new code was issued, but its image could not be shown. Reissue
              it again to get a new image.
            </p>
          )}
          <McDialogFooter>
            <McDialogClose
              render={
                <McButton variant="secondary" className="min-h-11">
                  Done
                </McButton>
              }
            />
          </McDialogFooter>
        </McDialogContent>
      </McDialog>
    </>
  )
}
