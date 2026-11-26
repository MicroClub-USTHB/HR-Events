import { useEffect, useMemo, useRef } from 'react'
import {
  DataTable,
  createDataTableColumns,
} from '@/shared/components/common/DataTable'
import { McBadge } from '@/shared/components/ui/mc-badge'
import { NO_ANSWER, answerText } from '../lib/answers'
import { formatDateTime } from '@/shared/lib/date'
import type { SubmissionColumn, SubmissionListItem } from '../types'
import { PersonIdentity } from '@/shared/components/common/PersonIdentity'
import { StatePill } from '@/shared/components/common/StatePill'

// The row carries the texts the table prints; ids alone would need a lookup per cell.
type ResponseRow = SubmissionListItem & {
  personName: string
  personEmail: string
  teamName: string
}

interface ResponsesTableProps {
  submissions: SubmissionListItem[]
  /** The form's fields shown as columns (the first few; the drawer shows every answer). */
  fields: SubmissionColumn[]
  /** Show the rows under a team heading, the data sorted by team. */
  groupByTeam: boolean
  onOpen: (submissionId: string) => void
}

// One row per response: who sent it, the first few answers, the stage, the team and when it arrived.
export function ResponsesTable({
  submissions,
  fields,
  groupByTeam,
  onOpen,
}: ResponsesTableProps) {
  const rows = useMemo(
    () =>
      submissions.map((submission) => ({
        ...submission,
        personName:
          submission.person?.name ??
          submission.submitterEmail ??
          'Unlinked response',
        personEmail:
          submission.person?.email ?? submission.submitterEmail ?? '',
        teamName: submission.eventPerson?.teamName ?? 'No team',
      })),
    [submissions],
  )

  const ordered = useMemo(() => {
    if (!groupByTeam) {
      return rows
    }
    // Teams in name order, "No team" last; within a team the API's newest-first order is kept.
    return [...rows].sort((a, b) => {
      const aNone = a.eventPerson?.teamName == null
      const bNone = b.eventPerson?.teamName == null
      if (aNone || bNone) {
        return aNone === bNone ? 0 : aNone ? 1 : -1
      }
      return a.teamName.localeCompare(b.teamName)
    })
  }, [rows, groupByTeam])

  // The columns must stay referentially stable (Table v9); the click handler is read through a ref so a new
  // one does not rebuild them.
  const onOpenRef = useRef(onOpen)
  useEffect(() => {
    onOpenRef.current = onOpen
  })

  const columns = useMemo(() => {
    const column = createDataTableColumns<ResponseRow>()
    return column.columns([
      column.accessor('personName', {
        header: 'Person',
        cell: (info) => (
          <span className="inline-flex flex-wrap items-center gap-2">
            <PersonIdentity name={info.getValue()}>
              <button
                type="button"
                onClick={() => onOpenRef.current(info.row.original.id)}
                data-submission-link={info.row.original.id}
                aria-label={`Open the response from ${info.getValue()}`}
                // 24px text + a 10px invisible hit area above and below: a 44px touch target.
                className="relative inline-flex min-h-6 items-center rounded-sm text-left font-medium after:absolute after:-inset-x-1 after:-inset-y-2.5 after:content-[''] break-words text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {info.getValue()}
              </button>
            </PersonIdentity>
            {info.row.original.isCurrent && (
              <StatePill tone="primary">Current</StatePill>
            )}
          </span>
        ),
      }),
      column.accessor('personEmail', {
        header: 'Email',
        cell: (info) => (
          <span className="block max-w-56 truncate break-all">
            {info.getValue() || NO_ANSWER}
          </span>
        ),
      }),
      ...fields.map((field) =>
        column.accessor((row) => answerText(row.preview[field.key]), {
          id: `field:${field.key}`,
          header: field.label,
          cell: (info) => {
            const text = info.getValue()
            // Truncated in the table; the drawer shows the whole answer.
            return (
              <span
                className="block max-w-56 truncate"
                title={text === NO_ANSWER ? undefined : text}
              >
                {text}
              </span>
            )
          },
        }),
      ),
      column.accessor((row) => row.eventPerson?.stageName ?? NO_ANSWER, {
        id: 'stage',
        header: 'Stage',
        cell: (info) =>
          info.row.original.eventPerson ? (
            <StatePill tone="primary">{info.getValue()}</StatePill>
          ) : (
            <span className="text-muted-foreground">{info.getValue()}</span>
          ),
      }),
      column.accessor((row) => row.teamName, {
        id: 'team',
        header: 'Team',
        cell: (info) =>
          info.row.original.eventPerson?.teamName ? (
            <McBadge variant="tag">{info.getValue()}</McBadge>
          ) : (
            <span className="text-muted-foreground">{info.getValue()}</span>
          ),
      }),
      column.accessor('receivedAt', {
        header: 'Received',
        cell: (info) => (
          <time
            dateTime={info.getValue().toISOString()}
            className="whitespace-nowrap"
          >
            {formatDateTime(info.getValue())}
          </time>
        ),
      }),
    ])
  }, [fields])

  return (
    <DataTable
      columns={columns}
      data={ordered}
      getRowId={(submission) => submission.id}
      getGroup={
        groupByTeam
          ? (submission) => ({
              key: submission.teamName,
              label: submission.teamName,
            })
          : undefined
      }
    />
  )
}
