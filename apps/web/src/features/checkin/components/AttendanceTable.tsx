import { createContext, use } from 'react'
import { RefreshCw } from 'lucide-react'
import {
  DataTable,
  createDataTableColumns,
} from '@/shared/components/common/DataTable'
import { McButton } from '@/shared/components/ui/mc-button'
import { formatDateTime, formatPersonType } from '../lib/format'
import type { Attendance } from '../types'
import { StatePill } from '@/shared/components/common/StatePill'
import { PersonIdentity } from '@/shared/components/common/PersonIdentity'
import { McBadge } from '@/shared/components/ui/mc-badge'

// The row action reaches the cell through context, so the columns stay at module scope (stable references).
const ReissueContext = createContext<(row: Attendance) => void>(() => {})

const column = createDataTableColumns<Attendance>()

const baseColumns = [
  column.accessor((row) => row.person.name, {
    id: 'name',
    header: 'Name',
    cell: (info) => <PersonIdentity name={info.getValue()} />,
  }),
  column.accessor((row) => row.person.type, {
    id: 'type',
    header: 'Type',
    cell: (info) => (
      <McBadge variant="tag">{formatPersonType(info.getValue())}</McBadge>
    ),
  }),
  column.accessor((row) => row.person.team, {
    id: 'team',
    header: 'Team',
    cell: (info) => {
      const team = info.getValue()
      return team ? (
        <McBadge variant="tag">{team}</McBadge>
      ) : (
        <span className="text-muted-foreground">—</span>
      )
    },
  }),
  column.accessor('checkedInAt', {
    header: 'Arrival',
    cell: (info) => {
      const arrival = info.getValue()
      return arrival ? (
        <time dateTime={arrival.toISOString()}>{formatDateTime(arrival)}</time>
      ) : (
        <StatePill tone="neutral">Not arrived</StatePill>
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
      aria-label={`Reissue code for ${row.person.name}`}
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
