import { Archive, Pencil, Plus, UsersRound } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { McCard } from '@/shared/components/ui/mc-card'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import { toast } from '@/shared/components/ui/mc-sonner'
import { useCan } from '@/shared/hooks/use-can'
import { toTeamError } from '../api/mappers'
import { useArchiveTeam } from '../api/mutations'
import { useTeams } from '../api/queries'
import type { Team } from '../types'
import { TeamFormDialog } from './TeamFormDialog'

interface TeamsPanelProps {
  eventId: string
  /** The teams of an archived event stay readable, but the API refuses every change (51002). */
  eventArchived: boolean
}

// The Teams tab of an event (scope S6): its participant teams.
export function TeamsPanel({ eventId, eventArchived }: TeamsPanelProps) {
  const teams = useTeams(eventId)
  // Cosmetic: the API refuses every change without events.create.
  const editable = useCan('events.create') && !eventArchived
  const [isCreating, setIsCreating] = useState(false)
  // The edited team is read from the list by id, so the dialog shows its current values and closes if the
  // team leaves the list (archived meanwhile). The id and the archived team outlive `open`, so a closing
  // dialog keeps its text during the exit animation.
  const [editingId, setEditingId] = useState<string>()
  const [isEditOpen, setIsEditOpen] = useState(false)
  const editing = teams.data?.find((team) => team.id === editingId)
  const [archiving, setArchiving] = useState<Team>()
  const [isArchiveOpen, setIsArchiveOpen] = useState(false)
  const archiveTeam = useArchiveTeam()
  const headingId = useId()
  // Archiving removes the row whose button opened the dialog, so focus goes to the heading instead.
  const headingRef = useRef<HTMLHeadingElement>(null)
  const archived = useRef(false)
  // The first team replaces the empty state, and with it the button that opened the dialog:
  // focus then goes to the heading too. A cancel keeps that button, so focus returns to it.
  const openedFromEmpty = useRef(false)
  const created = useRef(false)

  function archive(team: Team) {
    archiveTeam.mutate(team.id, {
      onSuccess: () => {
        archived.current = true
        setIsArchiveOpen(false)
        toast.success(`“${team.name}” is archived.`)
      },
    })
  }

  function startCreate() {
    openedFromEmpty.current = teams.data?.length === 0
    created.current = false
    setIsCreating(true)
  }

  return (
    <section className="flex flex-col gap-4" aria-labelledby={headingId}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id={headingId}
          ref={headingRef}
          tabIndex={-1}
          className="header-xs text-foreground outline-none"
        >
          Teams
        </h2>
        {/* The empty state carries its own button. */}
        {editable && teams.data !== undefined && teams.data.length > 0 && (
          <McButton
            icon="leading"
            iconDefinition={<Plus aria-hidden="true" />}
            onClick={startCreate}
            className="min-h-11"
          >
            New team
          </McButton>
        )}
      </div>

      {teams.data === undefined ? (
        teams.isError ? (
          <div className="flex flex-col items-start gap-3">
            <McAlert
              variant="destructive"
              title="The teams could not be loaded"
              description={toTeamError(teams.error).message}
            />
            <McButton
              variant="secondary"
              isLoading={teams.isFetching}
              onClick={() => void teams.refetch()}
              className="min-h-11"
            >
              Retry
            </McButton>
          </div>
        ) : (
          <TeamsSkeleton />
        )
      ) : teams.data.length === 0 ? (
        <EmptyState
          icon={<UsersRound />}
          title="No teams yet"
          description="An event without teams works as one team."
          action={
            editable ? (
              <McButton
                icon="leading"
                iconDefinition={<Plus aria-hidden="true" />}
                onClick={startCreate}
                className="min-h-11"
              >
                New team
              </McButton>
            ) : undefined
          }
        />
      ) : (
        <TeamList
          teams={teams.data}
          editable={editable}
          onEdit={(team) => {
            setEditingId(team.id)
            setIsEditOpen(true)
          }}
          onArchive={(team) => {
            archived.current = false
            setArchiving(team)
            setIsArchiveOpen(true)
          }}
        />
      )}

      <TeamFormDialog
        open={isCreating}
        onOpenChange={setIsCreating}
        eventId={eventId}
        onSaved={(team) => {
          created.current = true
          toast.success(`“${team.name}” is created.`)
        }}
        finalFocus={() =>
          openedFromEmpty.current && created.current ? headingRef.current : true
        }
      />
      <TeamFormDialog
        open={isEditOpen && editing !== undefined}
        onOpenChange={setIsEditOpen}
        eventId={eventId}
        team={editing}
        onSaved={() => toast.success('The changes are saved.')}
      />
      <ConfirmDialog
        open={isArchiveOpen}
        onOpenChange={(open) => {
          setIsArchiveOpen(open)
          archiveTeam.reset()
        }}
        title={`Archive “${archiving?.name ?? ''}”?`}
        description="The team leaves this list and can no longer be edited. Archiving cannot be undone here."
        confirmLabel="Archive"
        onConfirm={() => {
          if (archiving) {
            archive(archiving)
          }
        }}
        finalFocus={() => (archived.current ? headingRef.current : true)}
        isPending={archiveTeam.isPending}
        error={
          archiveTeam.isError
            ? toTeamError(archiveTeam.error).message
            : undefined
        }
      />
    </section>
  )
}

interface TeamListProps {
  teams: Team[]
  editable: boolean
  onEdit: (team: Team) => void
  onArchive: (team: Team) => void
}

function TeamList({ teams, editable, onEdit, onArchive }: TeamListProps) {
  return (
    <McCard>
      <ul className="flex flex-col divide-y divide-border">
        {teams.map((team) => (
          <li
            key={team.id}
            className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p className="paragraph-md font-medium break-words text-foreground">
                {team.name}
              </p>
              {/* Plain text, never HTML: line breaks are kept by CSS. */}
              <p className="paragraph-sm break-words whitespace-pre-line text-muted-foreground">
                {team.description || 'No description.'}
              </p>
            </div>
            {editable && (
              <div className="flex gap-1 self-end sm:self-auto">
                <McButton
                  variant="tertiary"
                  size="sm"
                  icon="only"
                  iconDefinition={<Pencil aria-hidden="true" />}
                  aria-label={`Edit ${team.name}`}
                  onClick={() => onEdit(team)}
                  className="min-h-11 min-w-11"
                />
                <McButton
                  variant="tertiary"
                  size="sm"
                  icon="only"
                  iconDefinition={<Archive aria-hidden="true" />}
                  aria-label={`Archive ${team.name}`}
                  onClick={() => onArchive(team)}
                  className="min-h-11 min-w-11"
                />
              </div>
            )}
          </li>
        ))}
      </ul>
    </McCard>
  )
}

function TeamsSkeleton() {
  return (
    <>
      <output className="sr-only">Loading the teams</output>
      <McSkeleton
        rectangle
        height={160}
        className="w-full"
        aria-hidden="true"
      />
    </>
  )
}
