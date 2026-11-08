import { useId } from 'react'
import { McAlert } from '@/shared/components/ui/mc-alert'
import {
  McSelect,
  McSelectContent,
  McSelectItem,
  McSelectTrigger,
  McSelectValue,
} from '@/shared/components/ui/mc-select'
import { toast } from '@/shared/components/ui/mc-sonner'
import { toPersonError } from '../api/mappers'
import { useAssignTeam } from '../api/mutations'
import { optionName } from '../lib/options'
import type { EventPerson, PeopleOption } from '../types'

// Select values are strings; this one stands for "no team".
const NO_TEAM = 'none'

interface PersonTeamSectionProps {
  person: EventPerson
  /** Cosmetic: the API refuses every change without events.create or on an archived event. */
  editable: boolean
  /** Undefined while the type list is not there. */
  isParticipant: boolean | undefined
  teams: PeopleOption[] | undefined
  teamsFailed: boolean
}

// The event person's team: a select for a participant HR may change, plain text otherwise (scope S6).
export function PersonTeamSection({
  person,
  editable,
  isParticipant,
  teams,
  teamsFailed,
}: PersonTeamSectionProps) {
  const labelId = useId()
  const assignTeam = useAssignTeam()
  const teamName = (teamId: string | null) =>
    teamId === null
      ? 'No team'
      : optionName(teamId, teams, teamsFailed, 'Unknown team')

  // Only a participant is ever in a team; the type list says who is one.
  const hint = !editable
    ? undefined
    : isParticipant === false
      ? 'Only participants can be in a team.'
      : isParticipant === undefined
        ? 'The team can be changed once the person types are loaded.'
        : teams === undefined
          ? teamsFailed
            ? 'The teams could not be loaded, so the team cannot be changed.'
            : undefined
          : undefined
  const canAssign = editable && isParticipant === true && teams !== undefined

  const items = [
    { value: NO_TEAM, label: 'No team' },
    ...(teams ?? []).map((team) => ({ value: team.id, label: team.name })),
  ]
  // The team list leaves archived teams out; the current team still needs a label.
  if (person.teamId && !items.some(({ value }) => value === person.teamId)) {
    items.push({ value: person.teamId, label: teamName(person.teamId) })
  }

  function change(value: string | null) {
    const teamId = !value || value === NO_TEAM ? null : value
    if (teamId === person.teamId) {
      return
    }
    assignTeam.mutate(
      { id: person.id, teamId },
      {
        onSuccess: (saved) =>
          toast.success(
            saved.teamId === null
              ? `“${saved.name}” is no longer in a team.`
              : `“${saved.name}” is now in “${teamName(saved.teamId)}”.`,
          ),
      },
    )
  }

  return (
    <div className="flex flex-col gap-1.5">
      {canAssign ? (
        <>
          <span
            id={labelId}
            className="paragraph-sm font-medium text-muted-foreground"
          >
            Team
          </span>
          <McSelect
            items={items}
            value={person.teamId ?? NO_TEAM}
            onValueChange={change}
            disabled={assignTeam.isPending}
          >
            <McSelectTrigger
              aria-labelledby={labelId}
              className="min-h-11 w-full"
            >
              <McSelectValue />
            </McSelectTrigger>
            <McSelectContent>
              {items.map((item) => (
                <McSelectItem key={item.value} value={item.value}>
                  {item.label}
                </McSelectItem>
              ))}
            </McSelectContent>
          </McSelect>
        </>
      ) : (
        <dl className="flex flex-col gap-0.5">
          <dt className="paragraph-sm text-muted-foreground">Team</dt>
          <dd className="paragraph-md break-words text-foreground">
            {teamName(person.teamId)}
          </dd>
        </dl>
      )}
      {hint && <p className="paragraph-sm text-muted-foreground">{hint}</p>}
      {assignTeam.isError && (
        <McAlert
          variant="destructive"
          title="The team was not changed"
          description={toPersonError(assignTeam.error).message}
        />
      )}
    </div>
  )
}
