import { Link } from '@tanstack/react-router'
import { useMemo } from 'react'
import {
  DataTable,
  createDataTableColumns,
} from '@/shared/components/common/DataTable'
import { McBadge } from '@/shared/components/ui/mc-badge'
import { formatDateTime } from '@/shared/lib/date'
import type { EventPhase, HrEvent } from '../types'

// An event stores only its phase id; the row carries the name read from the phase list.
type EventRow = HrEvent & { phaseName: string }

function phaseNameOf(phaseId: string | null, phases: EventPhase[]): string {
  if (phaseId === null) {
    return 'No phase'
  }
  return phases.find((phase) => phase.id === phaseId)?.name ?? 'Unknown phase'
}

const column = createDataTableColumns<EventRow>()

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
  column.accessor('phaseName', { header: 'Phase' }),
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
    cell: (info) =>
      info.getValue() ? (
        <McBadge variant="secondary">Archived</McBadge>
      ) : (
        <McBadge variant="outline">Active</McBadge>
      ),
  }),
])

interface EventsTableProps {
  events: HrEvent[]
  phases: EventPhase[]
}

export function EventsTable({ events, phases }: EventsTableProps) {
  const rows = useMemo(
    () =>
      events.map((event) => ({
        ...event,
        phaseName: phaseNameOf(event.phaseId, phases),
      })),
    [events, phases],
  )

  return (
    <DataTable columns={columns} data={rows} getRowId={(event) => event.id} />
  )
}
