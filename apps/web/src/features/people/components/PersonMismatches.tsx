import { Link } from '@tanstack/react-router'
import { useId, useState } from 'react'
import type { RefObject } from 'react'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { Pager } from '@/shared/components/common/Pager'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { toast } from '@/shared/components/ui/mc-sonner'
import { cn } from '@/shared/lib/utils'
import { toPersonError } from '../api/mappers'
import { useResolveMismatch } from '../api/mutations'
import { MISMATCH_PAGE_SIZE, useMismatches } from '../api/queries'
import type { MismatchSide, PersonMismatch } from '../types'

interface PersonMismatchesProps {
  eventId: string
  /** Cosmetic: the API refuses resolve and dismiss without events.create. */
  editable: boolean
  /** The mismatch page lives in the URL, owned by the route. */
  page: number
  onPageChange: (page: number) => void
  /** Where focus goes after a resolve or dismiss: the mismatch, and maybe the whole section, is gone. */
  afterChange: RefObject<HTMLElement | null>
}

// The unresolved identity mismatches of the event (issue #61): an email that matched one person and a
// Discord ID that matched another. Nothing is shown while there are none.
export function PersonMismatches({
  eventId,
  editable,
  page,
  onPageChange,
  afterChange,
}: PersonMismatchesProps) {
  const mismatches = useMismatches(eventId, page)
  const headingId = useId()

  // A page past the end (its last mismatch was resolved, or an old link) offers the last one left.
  const lastPage = Math.max(
    1,
    Math.ceil((mismatches.data?.total ?? 0) / MISMATCH_PAGE_SIZE),
  )

  // Nothing while loading: most events have none, and a skeleton would flash above every table.
  if (mismatches.data === undefined) {
    return mismatches.isError ? (
      <div className="flex flex-col items-start gap-3">
        <McAlert
          variant="destructive"
          title="The identity mismatches could not be loaded"
          description={toPersonError(mismatches.error).message}
        />
        <McButton
          variant="secondary"
          isLoading={mismatches.isFetching}
          onClick={() => void mismatches.refetch()}
          className="min-h-11"
        >
          Retry
        </McButton>
      </div>
    ) : null
  }

  const { total } = mismatches.data
  if (total === 0) {
    return null
  }

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-3 rounded-lg border border-destructive p-4"
    >
      <div className="flex flex-col gap-1">
        <h3 id={headingId} className="paragraph-md font-medium text-foreground">
          {total === 1
            ? '1 identity mismatch to check'
            : `${total} identity mismatches to check`}
        </h3>
        <p className="paragraph-sm text-muted-foreground">
          An email matched one person and a Discord ID another. Correct the
          person who is wrong and mark it resolved, or dismiss it when they
          really are different people.
        </p>
      </div>
      {mismatches.data.data.length === 0 && (
        <McButton
          variant="secondary"
          onClick={() => onPageChange(lastPage)}
          className="min-h-11 self-start"
        >
          Go to page {lastPage}
        </McButton>
      )}
      <ul
        className={cn(
          'flex flex-col gap-3 transition-opacity',
          mismatches.isPlaceholderData && 'opacity-60',
        )}
        aria-busy={mismatches.isPlaceholderData}
      >
        {mismatches.data.data.map((mismatch) => (
          <MismatchItem
            key={mismatch.id}
            mismatch={mismatch}
            editable={editable}
            afterChange={afterChange}
          />
        ))}
      </ul>
      {total > MISMATCH_PAGE_SIZE && (
        <Pager
          page={mismatches.data.page}
          pageSize={mismatches.data.pageSize}
          total={total}
          unit={{ one: 'mismatch', other: 'mismatches' }}
          onPageChange={onPageChange}
          label="Identity mismatch pages"
        />
      )}
    </section>
  )
}

function MismatchItem({
  mismatch,
  editable,
  afterChange,
}: {
  mismatch: PersonMismatch
  editable: boolean
  afterChange: RefObject<HTMLElement | null>
}) {
  const resolve = useResolveMismatch()
  const [confirmDismiss, setConfirmDismiss] = useState(false)
  const { keptPerson, otherPerson } = mismatch

  function run(dismiss: boolean) {
    resolve.mutate(
      { id: mismatch.id, dismiss },
      {
        onSuccess: () => {
          setConfirmDismiss(false)
          afterChange.current?.focus()
          toast.success(
            dismiss
              ? `“${keptPerson.name}” and “${otherPerson.name}” are kept as different people.`
              : 'The mismatch is resolved.',
          )
        },
      },
    )
  }

  return (
    <li className="flex flex-col gap-3 rounded-lg border border-border p-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <MismatchSideCard side={keptPerson} />
        <MismatchSideCard side={otherPerson} />
      </div>

      {/* A failed dismiss shows in its confirmation instead. */}
      {resolve.isError && !confirmDismiss && (
        <McAlert
          variant="destructive"
          title="The mismatch was not changed"
          description={toPersonError(resolve.error).message}
        />
      )}

      {editable && (
        <div className="flex flex-wrap gap-2">
          <McButton
            variant="secondary"
            isLoading={resolve.isPending && !confirmDismiss}
            disabled={resolve.isPending}
            onClick={() => run(false)}
            className="min-h-11"
          >
            Mark resolved
          </McButton>
          <McButton
            variant="tertiary"
            disabled={resolve.isPending}
            onClick={() => setConfirmDismiss(true)}
            className="min-h-11"
          >
            Different people
          </McButton>
        </div>
      )}

      <ConfirmDialog
        open={confirmDismiss}
        onOpenChange={setConfirmDismiss}
        title="Keep them as different people?"
        description={`“${keptPerson.name}” and “${otherPerson.name}” stay two persons, and this pair is never flagged again.`}
        confirmLabel="Different people"
        onConfirm={() => run(true)}
        isPending={resolve.isPending}
        error={
          resolve.isError ? toPersonError(resolve.error).message : undefined
        }
        // After a dismiss the button that opened it is gone.
        finalFocus={() => afterChange.current ?? true}
      />
    </li>
  )
}

// One person of the mismatch. A person in this event opens in the drawer, where HR corrects them;
// a person who is not in it cannot be edited here (an edit needs an event person).
function MismatchSideCard({ side }: { side: MismatchSide }) {
  const details = [
    { term: 'Email', value: side.email },
    { term: 'Discord ID', value: side.discordId ?? 'Not given' },
    { term: 'Organization', value: side.organization ?? 'Not given' },
  ]
  return (
    <div className="flex flex-col gap-2">
      {side.eventPersonId === null ? (
        <>
          <p className="paragraph-md font-medium break-words text-foreground">
            {side.name}
          </p>
          <p className="paragraph-sm text-muted-foreground">
            Not in this event, so they cannot be changed here.
          </p>
        </>
      ) : (
        <Link
          from="/dashboard/events/$eventId"
          search={(prev) => ({
            ...prev,
            person: side.eventPersonId ?? undefined,
          })}
          className="inline-flex min-h-11 items-center self-start rounded-sm font-medium break-words text-foreground underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {side.name}
        </Link>
      )}
      {/* Plain text, never HTML. */}
      <dl className="grid gap-1">
        {details.map(({ term, value }) => (
          <div key={term} className="flex flex-col">
            <dt className="paragraph-sm text-muted-foreground">{term}</dt>
            <dd className="paragraph-sm break-all text-foreground">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
