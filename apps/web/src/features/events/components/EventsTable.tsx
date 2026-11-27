import { Link } from '@tanstack/react-router'
import {
  DataTable,
  createDataTableColumns,
} from '@/shared/components/common/DataTable'
import { formatDateTime } from '../lib/date'
import type { HrEvent } from '../types'
import { EventStatusBadge } from './EventStatusBadge'

const column = createDataTableColumns<HrEvent>()

const columns = column.columns([
  column.accessor('name', {
    header: 'Name',
    cell: (info) => (
      <Link
        to="/dashboard/events/$eventId"
        params={{ eventId: info.row.original.id }}
        className="font-medium text-foreground underline-offset-4 hover:underline"
      >
        {info.getValue()}
      </Link>
    ),
  }),
  column.accessor('startsAt', {
    header: 'Starts',
    cell: (info) => formatDateTime(info.getValue()),
  }),
  column.accessor('endsAt', {
    header: 'Ends',
    cell: (info) => formatDateTime(info.getValue()),
  }),
  column.accessor('location', { header: 'Location' }),
  column.accessor('archived', {
    header: 'Status',
    cell: (info) => <EventStatusBadge archived={info.getValue()} />,
  }),
])

interface EventsTableProps {
  events: HrEvent[]
}

export function EventsTable({ events }: EventsTableProps) {
  return (
    <DataTable columns={columns} data={events} getRowId={(event) => event.id} />
  )
}
