import { createContext, use } from 'react'
import { RotateCcw } from 'lucide-react'
import {
  DataTable,
  createDataTableColumns,
} from '@/shared/components/common/DataTable'
import { McBadge } from '@/shared/components/ui/mc-badge'
import { McButton } from '@/shared/components/ui/mc-button'
import { STATUS_LABELS, formatDateTime } from '../lib/deliveries'
import { KIND_LABELS } from '../lib/labels'
import type { EmailDelivery, SendStatus } from '../types'

interface ResendState {
  onResend: (row: EmailDelivery) => void
  /** The row being requeued, if any. */
  resendingId: string | undefined
}

// The row action reaches the cell through context, so the columns stay at module scope (stable references).
const ResendContext = createContext<ResendState>({
  onResend: () => {},
  resendingId: undefined,
})

// The label always says the status: colour is never the only signal.
const STATUS_VARIANTS: Record<
  SendStatus,
  'secondary' | 'default' | 'outline' | 'destructive'
> = {
  pending: 'secondary',
  sending: 'default',
  sent: 'outline',
  failed: 'destructive',
}

const column = createDataTableColumns<EmailDelivery>()

const columns = column.columns([
  column.accessor('recipientName', {
    header: 'Recipient',
    cell: (info) => (
      <span className="flex flex-col">
        <span className="font-medium break-words text-foreground">
          {info.getValue()}
        </span>
        <span className="break-all text-muted-foreground">
          {info.row.original.recipientEmail}
        </span>
      </span>
    ),
  }),
  column.accessor('kind', {
    header: 'Email',
    cell: (info) => KIND_LABELS[info.getValue()],
  }),
  column.accessor('status', {
    header: 'Status',
    cell: (info) => (
      <McBadge variant={STATUS_VARIANTS[info.getValue()]}>
        {STATUS_LABELS[info.getValue()]}
      </McBadge>
    ),
  }),
  column.accessor('attempts', {
    header: 'Attempts',
  }),
  column.accessor('errorSummary', {
    header: 'Error',
    cell: (info) => (
      <span className="break-words">{info.getValue() ?? '—'}</span>
    ),
  }),
  column.accessor('sentAt', {
    header: 'Sent',
    cell: (info) => {
      const sentAt = info.getValue()
      return sentAt ? (
        <time dateTime={sentAt.toISOString()} className="whitespace-nowrap">
          {formatDateTime(sentAt)}
        </time>
      ) : (
        '—'
      )
    },
  }),
  column.display({
    id: 'actions',
    header: () => <span className="sr-only">Actions</span>,
    cell: (info) => <ResendButton row={info.row.original} />,
  }),
])

function ResendButton({ row }: { row: EmailDelivery }) {
  const { onResend, resendingId } = use(ResendContext)
  // Only a failed delivery can be requeued (the API refuses the others).
  if (row.status !== 'failed') {
    return null
  }
  return (
    <McButton
      variant="tertiary"
      size="sm"
      icon="leading"
      iconDefinition={<RotateCcw aria-hidden="true" />}
      aria-label={`Resend to ${row.recipientName}`}
      isLoading={resendingId === row.id}
      disabled={resendingId !== undefined}
      onClick={() => onResend(row)}
      className="min-h-11"
    >
      Resend
    </McButton>
  )
}

interface DeliveriesTableProps {
  rows: EmailDelivery[]
  onResend: (row: EmailDelivery) => void
  resendingId: string | undefined
}

export function DeliveriesTable({
  rows,
  onResend,
  resendingId,
}: DeliveriesTableProps) {
  return (
    <ResendContext value={{ onResend, resendingId }}>
      <DataTable columns={columns} data={rows} getRowId={(row) => row.id} />
    </ResendContext>
  )
}
