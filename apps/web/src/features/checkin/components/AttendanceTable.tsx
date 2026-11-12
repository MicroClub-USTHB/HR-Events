import { createContext, use } from 'react'
import { RefreshCw } from 'lucide-react'
import {
  DataTable,
  createDataTableColumns,
} from '@/shared/components/common/DataTable'
import { McBadge } from '@/shared/components/ui/mc-badge'
import { McButton } from '@/shared/components/ui/mc-button'
import { formatDateTime, formatPersonType } from '../lib/format'
import type { Attendance } from '../types'

// The row action reaches the cell through context, so the columns stay at module scope (stable references).
const ReissueContext = createContext<(row: Attendance) => void>(() => {})

const column = createDataTableColumns<Attendance>()

const baseColumns = [
  column.accessor((row) => row.person.name, {
    id: 'name',
    header: 'Name',
    cell: (info) => (
      <span className="font-medium break-words text-foreground">
        {info.getValue()}
      </span>
    ),
  }),
  column.accessor((row) => row.person.type, {
    id: 'type',
    header: 'Type',
    cell: (info) => formatPersonType(info.getValue()),
  }),
  column.accessor((row) => row.person.team, {
    id: 'team',
    header: 'Team',
    cell: (info) => info.getValue() ?? '—',
  }),
  column.accessor('checkedInAt', {
    header: 'Arrival',
    cell: (info) => {
      const arrival = info.getValue()
      return arrival ? (
        <time dateTime={arrival.toISOString()}>{formatDateTime(arrival)}</time>
      ) : (
        <McBadge variant="secondary">Not arrived</McBadge>
      )
    },
  }),
]

const readColumns = column.columns(baseColumns)

const editColumns = column.columns([
  ...baseColumns,
  column.display({
    id: 'actions',
    header: () => <span className="sr-only">Actions</span>,
    cell: (info) => <ReissueButton row={info.row.original} />,
  }),
])

function ReissueButton({ row }: { row: Attendance }) {
  const onReissue = use(ReissueContext)
  return (
    <McButton
      variant="tertiary"
      size="sm"
      className="min-h-11"
      icon="leading"
      iconDefinition={<RefreshCw aria-hidden="true" />}
      aria-label={`Reissue the code of ${row.person.name}`}
      onClick={() => onReissue(row)}
    >
      Reissue code
    </McButton>
  )
}

interface AttendanceTableProps {
  rows: Attendance[]
  /** Given only to members who may reissue (events.create); the column is left out otherwise. */
  onReissue?: (row: Attendance) => void
}

export function AttendanceTable({ rows, onReissue }: AttendanceTableProps) {
  return (
    <ReissueContext value={onReissue ?? (() => {})}>
      <DataTable
        columns={onReissue ? editColumns : readColumns}
        data={rows}
        getRowId={(row) => row.id}
      />
    </ReissueContext>
  )
}
