import { Link } from '@tanstack/react-router'
import { useMemo } from 'react'
import {
  DataTable,
  createDataTableColumns,
} from '@/shared/components/common/DataTable'
import { PersonIdentity } from '@/shared/components/common/PersonIdentity'
import { StatePill } from '@/shared/components/common/StatePill'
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
        <PersonIdentity name={info.getValue()} detail={info.row.original.email}>
          <Link
            from="/dashboard/events/$eventId"
            search={(prev) => ({ ...prev, person: info.row.original.id })}
            // Found by personLinkSelector (lib/person-link.ts) to give focus back on close.
            data-person-link={info.row.original.id}
            // A 44px touch target (24px text + a 10px invisible hit area above and below): on a phone this link is the only way to open the person.
            className="relative inline-flex min-h-6 items-center rounded-sm after:absolute after:-inset-x-1 after:-inset-y-2.5 after:content-[''] font-medium break-words text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {info.getValue()}
          </Link>
        </PersonIdentity>
        {info.row.original.hasUnresolvedMismatch && (
          <StatePill tone="destructive">Identity mismatch</StatePill>
        )}
      </span>
    ),
  }),
  column.accessor('typeName', {
    header: 'Type',
    cell: (info) => <McBadge variant="tag">{info.getValue()}</McBadge>,
  }),
  column.accessor('teamName', {
    header: 'Team',
    cell: (info) =>
      info.row.original.teamId === null ? (
        <span className="text-muted-foreground">{info.getValue()}</span>
      ) : (
        <McBadge variant="tag">{info.getValue()}</McBadge>
      ),
  }),
])

interface PeopleTableProps {
  people: EventPerson[]
  /** Undefined while the list is loading or failed to load. */
  teams: PeopleOption[] | undefined
  teamsFailed: boolean
  personTypes: PeopleOption[] | undefined
  personTypesFailed: boolean
  /** The person whose drawer is open; their row carries the highlight. */
  openPersonId?: string
}

export function PeopleTable({
  people,
  teams,
  teamsFailed,
  personTypes,
  personTypesFailed,
  openPersonId,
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
    <DataTable
      columns={columns}
      data={rows}
      getRowId={(person) => person.id}
      highlightedRowId={openPersonId}
    />
  )
}
