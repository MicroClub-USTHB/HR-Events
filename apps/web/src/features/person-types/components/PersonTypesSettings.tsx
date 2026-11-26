import { Plus, UsersRound } from 'lucide-react'
import { useRef, useState } from 'react'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { McBadge } from '@/shared/components/ui/mc-badge'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import { toast } from '@/shared/components/ui/mc-sonner'
import { useCan } from '@/shared/hooks/use-can'
import { toPersonTypeError } from '../api/mappers'
import { useArchivePersonType } from '../api/mutations'
import { usePersonTypes } from '../api/queries'
import type { PersonType } from '../types'
import { ArchivedPersonTypes } from './ArchivedPersonTypes'
import { PersonTypeFormDialog } from './PersonTypeFormDialog'
import { PersonTypeRow } from './PersonTypeRow'

// The club-wide person-type list (S12): names only. HR and executives add, rename and archive types;
// staff and participant are built in and locked.
export function PersonTypesSettings() {
  const types = usePersonTypes()
  // Cosmetic: the API refuses every change without events.create.
  const editable = useCan('events.create')
  const [isAdding, setIsAdding] = useState(false)
  // The type being archived. Kept after the dialog starts closing, so its title still names the type
  // during the closing animation; `open` follows isArchiving.
  const [archiving, setArchiving] = useState<PersonType>()
  const [isArchiving, setIsArchiving] = useState(false)
  const archivePersonType = useArchivePersonType()
  // Archiving removes the row whose button opened the dialog, so focus goes to the section's toggle instead.
  const triggerRef = useRef<HTMLHeadingElement>(null)
  const archived = useRef(false)

  function archive(type: PersonType) {
    archivePersonType.mutate(type.id, {
      onSuccess: () => {
        archived.current = true
        setIsArchiving(false)
        toast.success(`“${type.name}” is archived.`)
      },
    })
  }

  const active = types.data?.filter((type) => !type.archived) ?? []
  const archivedTypes = types.data?.filter((type) => type.archived) ?? []

  return (
    <section className="flex flex-col gap-3" aria-labelledby="person-types">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            ref={triggerRef}
            tabIndex={-1}
            className="header-xs text-foreground"
          >
            <span className="flex min-h-11 items-center gap-2">
              {/* Its own id, so the section's name stays "Person types" whatever the count. */}
              <span id="person-types">Person types</span>{' '}
              {types.data !== undefined && (
                <McBadge variant="secondary">{active.length}</McBadge>
              )}
            </span>
          </h2>
          {editable && types.data !== undefined && (
            <McButton
              variant="secondary"
              size="sm"
              icon="leading"
              iconDefinition={<Plus aria-hidden="true" />}
              onClick={() => setIsAdding(true)}
              className="min-h-11"
            >
              Add type
            </McButton>
          )}
        </div>

        {types.data === undefined &&
          (types.isError ? (
            <div className="flex flex-col items-start gap-3">
              <McAlert
                variant="destructive"
                title="The person types could not be loaded"
                description={toPersonTypeError(types.error).message}
              />
              <McButton
                variant="secondary"
                isLoading={types.isFetching}
                onClick={() => void types.refetch()}
                className="min-h-11"
              >
                Retry
              </McButton>
            </div>
          ) : (
            <PersonTypeListSkeleton />
          ))}

        <div className="flex flex-col gap-3">
          <p className="paragraph-sm text-muted-foreground">
            The kinds of people an event can involve. Each workflow is built for
            one of them.
          </p>
          {/* Nothing until the list arrives: the skeleton or the error above stands for it. */}
          {types.data === undefined ? null : active.length === 0 ? (
            // Staff and participant are seeded, so this only shows on a database without the seed.
            <EmptyState
              icon={<UsersRound />}
              title="No person types yet"
              description="Add the kinds of people your events involve."
            />
          ) : (
            // A compact grid: one column on a phone, up to three on a wide screen.
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {active.map((type) => (
                <PersonTypeRow
                  key={type.id}
                  type={type}
                  editable={editable}
                  onRenamed={(name) => toast.success(`Renamed to “${name}”.`)}
                  onArchive={() => {
                    archivePersonType.reset()
                    archived.current = false
                    setArchiving(type)
                    setIsArchiving(true)
                  }}
                />
              ))}
            </ul>
          )}
          {archivedTypes.length > 0 && (
            <ArchivedPersonTypes types={archivedTypes} />
          )}
        </div>
      </div>

      <PersonTypeFormDialog
        open={isAdding}
        onOpenChange={setIsAdding}
        onSaved={(type) => {
          toast.success(`“${type.name}” is added.`)
        }}
      />
      <ConfirmDialog
        open={isArchiving}
        onOpenChange={setIsArchiving}
        title={`Archive “${archiving?.name ?? ''}”?`}
        description="It can no longer be chosen for new workflows or renamed. People already linked to it keep it. Archiving cannot be undone here."
        confirmLabel="Archive"
        onConfirm={() => {
          if (archiving) {
            archive(archiving)
          }
        }}
        finalFocus={() => (archived.current ? triggerRef.current : true)}
        isPending={archivePersonType.isPending}
        error={
          archivePersonType.isError
            ? toPersonTypeError(archivePersonType.error).message
            : undefined
        }
      />
    </section>
  )
}

// One bar per row, about the height of the real list, so nothing jumps when it arrives.
function PersonTypeListSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      <output className="sr-only">Loading the person types</output>
      {Array.from({ length: 4 }, (_, row) => (
        <McSkeleton
          key={row}
          rectangle
          height={44}
          className="w-full"
          aria-hidden="true"
        />
      ))}
    </div>
  )
}

// For the settings route while its loader runs: the section's heading only.
export function PersonTypesSkeleton() {
  return <McSkeleton rectangle height={44} className="w-full max-w-40" />
}
