import { useId, useState } from 'react'
import { FileText } from 'lucide-react'
import type { ReactNode } from 'react'
import { Pager } from '@/shared/components/common/Pager'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import {
  McSelect,
  McSelectContent,
  McSelectItem,
  McSelectTrigger,
  McSelectValue,
} from '@/shared/components/ui/mc-select'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import { toast } from '@/shared/components/ui/mc-sonner'
import { cn } from '@/shared/lib/utils'
import { toPersonError } from '../api/mappers'
import { useAssignTeam } from '../api/mutations'
import { usePeople } from '../api/queries'
import {
  STATUS_LABELS,
  STATUS_ORDER,
  countByStatus,
  statusOfKind,
} from '../lib/team-status'
import type { MemberStatus } from '../lib/team-status'
import type { EventPerson } from '../types'

// A team has a handful of members: the API's largest page shows them all at once, so the counts are the team's.
const PAGE_SIZE = 100
// Select values are strings; this one stands for "no team".
const NO_TEAM = 'none'

// Soft tints that say the status at a glance: blue accepted, amber waitlisted, red rejected, grey still to decide.
const STATUS_FILL: Record<MemberStatus, string> = {
  accepted: 'bg-primary',
  attended: 'bg-primary',
  waitlisted: 'bg-amber-500',
  rejected: 'bg-destructive',
  review: 'bg-muted-foreground/40',
}

const STATUS_TONE: Record<MemberStatus, string> = {
  accepted: 'bg-primary/10 text-primary',
  attended: 'bg-primary/10 text-primary',
  waitlisted: 'bg-amber-500/15 text-amber-600',
  rejected: 'bg-destructive/10 text-destructive',
  review: 'bg-muted text-muted-foreground',
}

interface TeamMembersProps {
  eventId: string
  teamId: string
  /** The event's workflow stages by id, to say where each member stands. From the route. */
  stages?: Record<string, { name: string; kind: string }>
  /** The event's teams, so a member can be moved. From the route. */
  teams?: { id: string; name: string }[]
  /** Cosmetic: the API refuses every move without events.create or on an archived event. */
  editable?: boolean
  /** Shown above the members, with who is already decided (the route puts the team decision buttons here). */
  actions?: (
    members: { id: string; name: string; decided: boolean }[],
  ) => ReactNode
  /** Shown under one member (the route puts that member's decision buttons here). */
  memberActions?: (member: {
    id: string
    name: string
    status: MemberStatus
  }) => ReactNode
  /** What the member wrote on the form, shown when "Answers" is opened. From the route (review feature). */
  memberAnswers?: (submissionId: string) => ReactNode
}

// The members of one team, for the Teams tab (the route passes it in, so teams never imports people):
// how many are accepted, waitlisted or rejected, where each stands, what they typed when the team was matched by
// similarity, and a way to move them to another team. Read from the people list filtered by team.
export function TeamMembers({
  eventId,
  teamId,
  stages,
  teams,
  editable = false,
  actions,
  memberActions,
  memberAnswers,
}: TeamMembersProps) {
  const [page, setPage] = useState(1)
  const members = usePeople(eventId, { page, pageSize: PAGE_SIZE, teamId })

  if (members.data === undefined) {
    return members.isError ? (
      <div className="flex flex-col items-start gap-3">
        <McAlert
          variant="destructive"
          title="The members could not be loaded"
          description={toPersonError(members.error).message}
        />
        <McButton
          variant="secondary"
          isLoading={members.isFetching}
          onClick={() => void members.refetch()}
          className="min-h-11"
        >
          Retry
        </McButton>
      </div>
    ) : (
      <McSkeleton
        rectangle
        height={88}
        className="w-full"
        aria-busy="true"
        aria-label="Loading the members"
      />
    )
  }

  if (members.data.total === 0) {
    return <p className="paragraph-sm text-muted-foreground">No members yet</p>
  }

  const statusOf = (member: EventPerson) =>
    statusOfKind(stages?.[member.stageId]?.kind)
  const counts = stages ? countByStatus(members.data.data.map(statusOf)) : []
  const otherTeams = (teams ?? []).filter((team) => team.id !== teamId)

  return (
    <div className="flex flex-col gap-3">
      {counts.length > 0 && (
        <div className="flex flex-col gap-2">
          <div
            aria-hidden="true"
            className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-muted"
          >
            {STATUS_ORDER.map((status) => {
              const count =
                counts.find((entry) => entry.status === status)?.count ?? 0
              return count > 0 ? (
                <span
                  key={status}
                  style={{ flex: count }}
                  className={cn('h-full', STATUS_FILL[status])}
                />
              ) : null
            })}
          </div>
          <ul
            aria-label="Members by status"
            className="flex flex-wrap gap-x-4 gap-y-1"
          >
            {STATUS_ORDER.map((status) => {
              const count =
                counts.find((entry) => entry.status === status)?.count ?? 0
              return (
                <li
                  key={status}
                  className="paragraph-sm flex items-center gap-1.5 text-muted-foreground"
                >
                  <span
                    aria-hidden="true"
                    className={cn('size-2 rounded-full', STATUS_FILL[status])}
                  />
                  <b className="font-semibold text-foreground">{count}</b>{' '}
                  {STATUS_LABELS[status]}
                </li>
              )
            })}
          </ul>
        </div>
      )}
      <ul className="flex flex-col gap-3" aria-label="Members">
        {members.data.data.map((member) => (
          <MemberRow
            key={member.id}
            member={member}
            stageName={stages?.[member.stageId]?.name}
            status={stages ? statusOf(member) : undefined}
            moveTo={editable && teams ? otherTeams : undefined}
            actions={memberActions?.({
              id: member.id,
              name: member.name,
              status: statusOf(member),
            })}
            answers={
              memberAnswers && member.sourceSubmissionId
                ? memberAnswers(member.sourceSubmissionId)
                : undefined
            }
          />
        ))}
      </ul>
      {stages && actions && (
        // Pinned to the bottom of the team, so the decision is in reach however many members there are.
        <div className="sticky bottom-0 z-10 -mx-4 -mb-4 border-t border-border bg-card px-4 py-3 shadow-[0_-8px_18px_rgb(0_0_0/0.05)]">
          {actions(
            members.data.data.map((member) => ({
              id: member.id,
              name: member.name,
              decided: statusOf(member) !== 'review',
            })),
          )}
        </div>
      )}
      {members.data.total > PAGE_SIZE && (
        <Pager
          page={members.data.page}
          pageSize={members.data.pageSize}
          total={members.data.total}
          unit={{ one: 'member', other: 'members' }}
          onPageChange={setPage}
        />
      )}
    </div>
  )
}

function MemberRow({
  member,
  stageName,
  status,
  moveTo,
  actions,
  answers,
}: {
  answers?: ReactNode
  actions?: ReactNode
  member: EventPerson
  stageName: string | undefined
  status: MemberStatus | undefined
  moveTo: { id: string; name: string }[] | undefined
}) {
  const assignTeam = useAssignTeam()
  const labelId = useId()
  const [showAnswers, setShowAnswers] = useState(false)

  function move(teamId: string | null) {
    if (!teamId) {
      return
    }
    const target = teamId === NO_TEAM ? null : teamId
    const name =
      target === null
        ? 'no team'
        : (moveTo?.find((team) => team.id === target)?.name ?? 'the team')
    assignTeam.mutate(
      { id: member.id, teamId: target },
      {
        onSuccess: () => toast.success(`${member.name} is now in ${name}.`),
        onError: (error) => toast.error(toPersonError(error).message),
      },
    )
  }

  return (
    <li className="flex min-w-0 flex-col rounded-xl border border-border bg-background">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 p-3.5 md:grid-cols-[auto_minmax(0,1fr)_auto]">
        <span
          aria-hidden="true"
          className={cn(
            'flex size-10 items-center justify-center rounded-full paragraph-sm font-bold',
            status ? STATUS_TONE[status] : 'bg-muted text-muted-foreground',
          )}
        >
          {member.name.trim().charAt(0).toUpperCase()}
        </span>
        <div className="flex min-w-0 flex-col">
          <span className="flex flex-wrap items-center gap-2">
            <span className="paragraph-md font-semibold break-words text-foreground">
              {member.name}
            </span>
            {status && (
              <span
                className={cn(
                  'paragraph-xs rounded-full px-2 py-0.5 font-semibold',
                  STATUS_TONE[status],
                )}
              >
                {stageName ?? STATUS_LABELS[status]}
              </span>
            )}
          </span>
          <span className="paragraph-sm break-all text-muted-foreground">
            {member.email}
          </span>
          {member.teamTypedName && (
            // The person wrote another spelling than the team's name: HR sees both, and can move them if the match is wrong.
            <span className="paragraph-xs text-muted-foreground">
              Typed “{member.teamTypedName}”, matched to this team.
            </span>
          )}
        </div>
        {actions && (
          <div className="col-span-2 flex flex-wrap items-center gap-2 md:col-span-1 md:justify-end">
            {actions}
          </div>
        )}
      </div>
      {(answers !== undefined || moveTo) && (
        <div className="flex flex-wrap items-center gap-3 rounded-b-xl border-t border-border bg-muted/40 px-3.5 py-2">
          {answers !== undefined && (
            <McButton
              variant="link"
              size="sm"
              icon="leading"
              iconDefinition={<FileText aria-hidden="true" />}
              aria-expanded={showAnswers}
              onClick={() => setShowAnswers(!showAnswers)}
              className="min-h-11 sm:min-h-8"
            >
              {showAnswers ? 'Hide answers' : 'Answers'}
            </McButton>
          )}
          {moveTo && (
            <div className="ml-auto">
              <span id={labelId} className="sr-only">
                Move {member.name} to
              </span>
              <McSelect
                items={[
                  ...moveTo.map((team) => ({
                    value: team.id,
                    label: team.name,
                  })),
                  { value: NO_TEAM, label: 'No team' },
                ]}
                value={null}
                onValueChange={move}
                disabled={assignTeam.isPending}
              >
                <McSelectTrigger
                  aria-labelledby={labelId}
                  className="min-h-11 w-full sm:min-h-8 sm:w-40"
                >
                  <McSelectValue placeholder="Move to…" />
                </McSelectTrigger>
                <McSelectContent>
                  {moveTo.map((team) => (
                    <McSelectItem key={team.id} value={team.id}>
                      {team.name}
                    </McSelectItem>
                  ))}
                  <McSelectItem value={NO_TEAM}>No team</McSelectItem>
                </McSelectContent>
              </McSelect>
            </div>
          )}
        </div>
      )}
      {showAnswers && answers !== undefined && (
        <div className="border-t border-border p-3.5">{answers}</div>
      )}
    </li>
  )
}
