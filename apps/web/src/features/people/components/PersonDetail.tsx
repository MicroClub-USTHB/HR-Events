import { UserX } from 'lucide-react'
import type { ReactNode } from 'react'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { McDialogHeader, McDialogTitle } from '@/shared/components/ui/mc-dialog'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import { ApiError } from '@/shared/types'
import { toPersonError } from '../api/mappers'
import { useEventPerson } from '../api/queries'
import type { PeopleOption } from '../types'
import { PersonSummary } from './PersonSummary'

export interface PersonLists {
  /** Undefined while the list is loading or failed to load. */
  teams: PeopleOption[] | undefined
  teamsFailed: boolean
  personTypes: PeopleOption[] | undefined
  personTypesFailed: boolean
}

export type PersonDetailProps = PersonLists & {
  id: string
  eventId: string
  /** Cosmetic: the API refuses every change without events.create or on an archived event. */
  editable: boolean
  /** Shown under the details: what other features say about this event person, composed by the route. */
  personExtra?: (person: {
    id: string
    sourceSubmissionId: string | null
  }) => ReactNode
}

// The content of the drawer: one event person, or why they cannot be shown.
export function PersonDetail({
  id,
  eventId,
  personExtra,
  ...rest
}: PersonDetailProps) {
  const person = useEventPerson(id)

  if (person.data === undefined && !person.isError) {
    return (
      <>
        <McDialogHeader>
          <McDialogTitle>Loading the person…</McDialogTitle>
        </McDialogHeader>
        <output aria-label="Loading the person" className="block">
          <McSkeleton rectangle height={320} className="w-full" />
        </output>
      </>
    )
  }

  // A person of another event (an old or edited link) is not shown here.
  const isMissing =
    (person.error instanceof ApiError && person.error.status === 404) ||
    (person.data !== undefined && person.data.eventId !== eventId)
  if (isMissing) {
    return (
      <>
        <McDialogHeader>
          <McDialogTitle>Person not found</McDialogTitle>
        </McDialogHeader>
        <EmptyState
          icon={<UserX />}
          title="This person is not in this event"
          description="They may have been removed, or the link points at another event."
        />
      </>
    )
  }

  if (person.data === undefined) {
    return (
      <>
        <McDialogHeader>
          <McDialogTitle>The person could not be loaded</McDialogTitle>
        </McDialogHeader>
        <div className="flex flex-col items-start gap-3">
          <McAlert
            variant="destructive"
            title="The person could not be loaded"
            description={toPersonError(person.error).message}
          />
          <McButton
            variant="secondary"
            isLoading={person.isFetching}
            onClick={() => void person.refetch()}
            className="min-h-11"
          >
            Retry
          </McButton>
        </div>
      </>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <PersonSummary person={person.data} {...rest} />
      {personExtra?.({
        id,
        sourceSubmissionId: person.data.sourceSubmissionId,
      })}
    </div>
  )
}
