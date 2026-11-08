import { Link } from '@tanstack/react-router'
import { useMemo } from 'react'
import {
  DataTable,
  createDataTableColumns,
} from '@/shared/components/common/DataTable'
import { McBadge } from '@/shared/components/ui/mc-badge'
import { optionName } from '../lib/options'
import type { EventPerson, PeopleOption } from '../types'

// An event person stores ids only; the row carries the names read from the route's lists.
type PersonRow = EventPerson & { typeName: string; teamName: string }

const column = createDataTableColumns<PersonRow>()

const columns = column.columns([
  column.accessor('name', {
    header: 'Name',
    // A link, not a button: the open person lives in the URL, so the drawer can be shared and survives a refresh.
    cell: (info) => (
      <span className="inline-flex flex-wrap items-center gap-2">
        <Link
          from="/dashboard/events/$eventId"
          search={(prev) => ({ ...prev, person: info.row.original.id })}
          // Found by personLinkSelector (lib/person-link.ts) to give focus back on close.
          data-person-link={info.row.original.id}
          // 44px tall: on a phone this link is the only way to open the person.
          className="inline-flex min-h-11 items-center rounded-sm font-medium break-words text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {info.getValue()}
        </Link>
        {info.row.original.hasUnresolvedMismatch && (
          <McBadge variant="destructive">Identity mismatch</McBadge>
        )}
      </span>
    ),
  }),
  column.accessor('email', {
    header: 'Email',
    cell: (info) => <span className="break-all">{info.getValue()}</span>,
  }),
  column.accessor('typeName', { header: 'Type' }),
  column.accessor('teamName', { header: 'Team' }),
])

interface PeopleTableProps {
  people: EventPerson[]
  /** Undefined while the list is loading or failed to load. */
  teams: PeopleOption[] | undefined
  teamsFailed: boolean
  personTypes: PeopleOption[] | undefined
  personTypesFailed: boolean
}

export function PeopleTable({
  people,
  teams,
  teamsFailed,
  personTypes,
  personTypesFailed,
}: PeopleTableProps) {
  const rows = useMemo(
    () =>
      people.map((person) => ({
        ...person,
        typeName: optionName(
          person.typeId,
          personTypes,
          personTypesFailed,
          'Unknown type',
        ),
        // The team list leaves archived teams out, so a person can still point at one.
        teamName:
          person.teamId === null
            ? 'No team'
            : optionName(person.teamId, teams, teamsFailed, 'Unknown team'),
      })),
    [people, teams, teamsFailed, personTypes, personTypesFailed],
  )

  return (
    <DataTable columns={columns} data={rows} getRowId={(person) => person.id} />
  )
}
