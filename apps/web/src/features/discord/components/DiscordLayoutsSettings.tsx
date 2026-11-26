import { ChevronRight, LayoutTemplate, Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McBadge } from '@/shared/components/ui/mc-badge'
import { McButton } from '@/shared/components/ui/mc-button'
import {
  McCollapsible,
  McCollapsibleContent,
  McCollapsibleTrigger,
} from '@/shared/components/ui/mc-collapsible'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import { toast } from '@/shared/components/ui/mc-sonner'
import { useCan } from '@/shared/hooks/use-can'
import { toDiscordError } from '../api/mappers'
import { useDeleteDiscordLayout } from '../api/mutations'
import { useDiscordLayouts } from '../api/queries'
import type { DiscordLayout } from '../types'
import { DiscordLayoutDialog } from './DiscordLayoutDialog'
import { DiscordLayoutRow } from './DiscordLayoutRow'

// The club-wide layout templates (S4): what "Set up the server" creates on an event's Discord.
// Any member of the dashboard reads them; HR and executives (events.create) add, edit and delete.
export function DiscordLayoutsSettings() {
  const layouts = useDiscordLayouts()
  // Cosmetic: the API refuses every change without events.create.
  const editable = useCan('events.create')
  const [isOpen, setIsOpen] = useState(false)
  // The template in the editor (none = a new one) and the one being deleted. Both are kept after their
  // dialog starts closing, so its text does not change during the closing animation.
  const [editing, setEditing] = useState<DiscordLayout>()
  const [isEditing, setIsEditing] = useState(false)
  const [deleting, setDeleting] = useState<DiscordLayout>()
  const [isDeleting, setIsDeleting] = useState(false)
  const deleteLayout = useDeleteDiscordLayout()
  // Deleting removes the row whose button opened the dialog, so focus goes to the section's toggle instead.
  const triggerRef = useRef<HTMLButtonElement>(null)
  const deleted = useRef(false)

  function openEditor(layout?: DiscordLayout) {
    setEditing(layout)
    setIsEditing(true)
  }

  function remove(layout: DiscordLayout) {
    deleteLayout.mutate(layout.id, {
      onSuccess: () => {
        deleted.current = true
        setIsDeleting(false)
        toast.success(`“${layout.name}” is deleted.`)
      },
    })
  }

  return (
    <section className="flex flex-col gap-3" aria-labelledby="discord-layouts">
      {/* Closed by default, so Settings stays short; the count says what is inside. */}
      <McCollapsible
        open={isOpen}
        onOpenChange={setIsOpen}
        className="flex flex-col gap-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="header-xs text-foreground">
            <McCollapsibleTrigger
              ref={triggerRef}
              className="flex min-h-11 items-center gap-2 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring [&[data-panel-open]>svg]:rotate-90"
            >
              <ChevronRight
                className="size-5 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none"
                aria-hidden="true"
              />
              {/* Its own id, so the section's name stays the same whatever the count. */}
              <span id="discord-layouts">Discord layout templates</span>{' '}
              {layouts.data !== undefined && (
                <McBadge variant="secondary">{layouts.data.length}</McBadge>
              )}
            </McCollapsibleTrigger>
          </h2>
          {editable && layouts.data !== undefined && (
            <McButton
              variant="secondary"
              size="sm"
              icon="leading"
              iconDefinition={<Plus aria-hidden="true" />}
              onClick={() => openEditor()}
              className="min-h-11"
            >
              Add template
            </McButton>
          )}
        </div>

        {/* Loading and errors show even while the section is closed. */}
        {layouts.data === undefined &&
          (layouts.isError ? (
            <div className="flex flex-col items-start gap-3">
              <McAlert
                variant="destructive"
                title="The layout templates could not be loaded"
                description={toDiscordError(layouts.error).message}
              />
              <McButton
                variant="secondary"
                isLoading={layouts.isFetching}
                onClick={() => void layouts.refetch()}
                className="min-h-11"
              >
                Retry
              </McButton>
            </div>
          ) : (
            // Closed, the section is a heading only, so the list skeleton shows once it is opened.
            isOpen && <LayoutListSkeleton />
          ))}

        <McCollapsibleContent className="flex flex-col gap-3">
          <p className="paragraph-sm text-muted-foreground">
            The categories, channels and roles an event’s Discord server is set
            up with. Pick one in the event’s Discord tab.
          </p>
          {/* Nothing until the list arrives: the skeleton or the error above stands for it. */}
          {layouts.data === undefined ? null : layouts.data.length === 0 ? (
            <EmptyState
              icon={<LayoutTemplate />}
              title="No layout template yet"
              description={
                editable
                  ? 'Add one to set up an event’s Discord server in one step.'
                  : 'HR and executives add them here.'
              }
            />
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {layouts.data.map((layout) => (
                <DiscordLayoutRow
                  key={layout.id}
                  layout={layout}
                  editable={editable}
                  onEdit={() => openEditor(layout)}
                  onDelete={() => {
                    deleteLayout.reset()
                    deleted.current = false
                    setDeleting(layout)
                    setIsDeleting(true)
                  }}
                />
              ))}
            </ul>
          )}
        </McCollapsibleContent>
      </McCollapsible>

      <DiscordLayoutDialog
        open={isEditing}
        onOpenChange={setIsEditing}
        layout={editing}
        onSaved={(layout, created) => {
          // The saved template is shown even if the section was closed.
          setIsOpen(true)
          toast.success(
            created
              ? `“${layout.name}” is added.`
              : `“${layout.name}” is saved.`,
          )
        }}
      />
      <ConfirmDialog
        open={isDeleting}
        onOpenChange={setIsDeleting}
        title={`Delete “${deleting?.name ?? ''}”?`}
        description="It can no longer be picked to set up a server. Events already set up from it keep their channels and roles. Deleting cannot be undone."
        confirmLabel="Delete"
        onConfirm={() => {
          if (deleting) {
            remove(deleting)
          }
        }}
        finalFocus={() => (deleted.current ? triggerRef.current : true)}
        isPending={deleteLayout.isPending}
        error={
          deleteLayout.isError
            ? toDiscordError(deleteLayout.error).message
            : undefined
        }
      />
    </section>
  )
}

// One bar per row, about the height of the real list, so nothing jumps when it arrives.
function LayoutListSkeleton() {
  return (
    <div
      className="flex flex-col gap-2"
      aria-busy="true"
      aria-label="Loading the layout templates"
    >
      {Array.from({ length: 2 }, (_, row) => (
        <McSkeleton key={row} rectangle height={56} className="w-full" />
      ))}
    </div>
  )
}

// For the settings route while its loader runs: the section starts closed, so its heading only.
export function DiscordLayoutsSkeleton() {
  return <McSkeleton rectangle height={44} className="w-full max-w-64" />
}
