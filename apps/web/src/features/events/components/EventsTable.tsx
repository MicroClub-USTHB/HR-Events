import {
  DataTable,
  createDataTableColumns,
} from '@/shared/components/common/DataTable'
import type { HrEvent } from '../types'

const column = createDataTableColumns<HrEvent>()

const columns = column.columns([
  column.accessor('name', { header: 'Name' }),
  column.accessor('location', { header: 'Location' }),
  column.accessor('startsAt', {
    header: 'Starts',
    cell: (info) => info.getValue().toLocaleString(),
  }),
  column.accessor('registrationStatus', { header: 'Registration' }),
])

export function EventsTable({ events }: { events: Array<HrEvent> }) {
  return (
    <DataTable columns={columns} data={events} getRowId={(event) => event.id} />
  )
}
