import { Link } from '@tanstack/react-router'
import { Archive, ArrowLeft, Pencil } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { EventPermission } from '@hr-event/contracts'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { PageHeader } from '@/shared/components/common/PageHeader'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { McCard } from '@/shared/components/ui/mc-card'
import {
  McSelect,
  McSelectContent,
  McSelectItem,
  McSelectTrigger,
  McSelectValue,
} from '@/shared/components/ui/mc-select'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import {
  McTabs,
  McTabsList,
  McTabsPanel,
  McTabsTrigger,
} from '@/shared/components/ui/mc-tabs'
import { toast } from '@/shared/components/ui/mc-sonner'
import { usePermissions } from '@/shared/hooks/use-can'
import { formatDateTime } from '../lib/date'
import { toEventError } from '../api/mappers'
import { useArchiveEvent, useUpdateEvent } from '../api/mutations'
import { useEvent, usePhases } from '../api/queries'
import type { EventPhase, EventTab, EventTabPanels, HrEvent } from '../types'
import { EventDetailSkeleton } from './EventDetailSkeleton'
import { EventFormDialog } from './EventFormDialog'
import { EventStatusBadge } from './EventStatusBadge'

// Each tab names the permissions that open it (any one); none means every member who can open the event.
const TABS: { id: EventTab; label: string; permissions?: EventPermission[] }[] =
  [
    { id: 'overview', label: 'Overview' },
    // Reading people needs one of these (issue #13); events.email.send and events.checkin alone do not.
    {
      id: 'people',
      label: 'People',
      permissions: ['events.create', 'events.review', 'events.responses.read'],
    },
    { id: 'teams', label: 'Teams' },
    // Any member who opens the event reads its workflows (scope S11); only events.create changes them.
    { id: 'workflows', label: 'Workflows' },
    // Any member who opens the event reads its forms (the API's list allows every dashboard permission).
    { id: 'forms', label: 'Forms' },
    {
      id: 'emails',
      label: 'Emails',
      permissions: ['events.create', 'events.email.send'],
    },
    // Any member who opens the event reads its workflows (scope S11); only events.create changes them.
    { id: 'workflows', label: 'Workflows' },
    // Any member who opens the event reads its Discord (scope S4); only events.create changes it.
    { id: 'discord', label: 'Discord' },
  ]

// Select values are strings; this one stands for "no phase".
const NO_PHASE = 'none'

interface EventDetailPageProps {
  eventId: string
  tab: EventTab
  /** The route owns the tab (it lives in the URL); the page only asks for a change. */
  onTabChange: (tab: EventTab) => void
  /** The screens of the other tabs, built by the route (see EventTabPanels). */
  panels?: EventTabPanels
}

export function EventDetailPage({
  eventId,
  tab,
  onTabChange,
  panels = {},
}: EventDetailPageProps) {
  const event = useEvent(eventId)
  const phases = usePhases()
  const permissions = usePermissions()

  if (event.data === undefined) {
    return event.isError ? (
      <div className="flex flex-col items-start gap-3">
        <McAlert
          variant="destructive"
          title="The event could not be loaded"
          description={toEventError(event.error).message}
        />
        <McButton
          variant="secondary"
          onClick={() => void event.refetch()}
          className="min-h-11"
        >
          Retry
        </McButton>
      </div>
    ) : (
      <EventDetailSkeleton />
    )
  }

  const visibleTabs = TABS.filter(
    ({ id, permissions: needed }) =>
      (id === 'overview' || panels[id] !== undefined) &&
      (!needed ||
        needed.some((permission) => permissions.includes(permission))),
  )
  // A tab the member cannot use (a shared link, say) falls back to the first one they can.
  const activeTab = visibleTabs.some(({ id }) => id === tab)
    ? tab
    : visibleTabs[0]?.id

  return (
    <EventDetail
      event={event.data}
      phases={phases.data}
      phasesFailed={phases.isError}
      phasesError={
        phases.isError ? toEventError(phases.error).message : undefined
      }
      onRetryPhases={() => void phases.refetch()}
      canEdit={permissions.includes('events.create')}
      tabs={visibleTabs}
      activeTab={activeTab}
      onTabChange={onTabChange}
      panels={panels}
    />
  )
}

interface EventDetailProps {
  event: HrEvent
  /** Undefined while the phase list is loading or failed to load. */
  phases: EventPhase[] | undefined
  phasesFailed: boolean
  phasesError: string | undefined
  onRetryPhases: () => void
  canEdit: boolean
  tabs: typeof TABS
  activeTab: EventTab | undefined
  onTabChange: (tab: EventTab) => void
  panels: EventTabPanels
}

function EventDetail({
  event,
  phases,
  phasesFailed,
  phasesError,
  onRetryPhases,
  canEdit,
  tabs,
  activeTab,
  onTabChange,
  panels,
}: EventDetailProps) {
  const updateEvent = useUpdateEvent()
  const archiveEvent = useArchiveEvent()
  const [isEditing, setIsEditing] = useState(false)
  const [isArchiving, setIsArchiving] = useState(false)
  const [phaseError, setPhaseError] = useState<string>()
  const phaseLabelId = useId()
  // Archiving removes the button that opened the dialog, so focus goes to the page heading instead.
  const headingRef = useRef<HTMLHeadingElement>(null)
  const archived = useRef(false)

  // Cosmetic: the API refuses every change without events.create, and any change to an archived event (51002).
  const editable = canEdit && !event.archived
  const phaseName = (id: string | null) => {
    if (id === null) {
      return 'No phase'
    }
    if (phases === undefined) {
      return phasesFailed ? 'Not available' : 'Loading…'
    }
    return phases.find((phase) => phase.id === id)?.name ?? 'Unknown phase'
  }

  // An event's phase can be changed but not cleared, so "No phase" is listed only while the event has none.
  const phaseItems = [
    ...(event.phaseId ? [] : [{ value: NO_PHASE, label: 'No phase' }]),
    ...(phases ?? []).map((phase) => ({ value: phase.id, label: phase.name })),
  ]
  // A phase deleted meanwhile still needs a label in the select.
  if (
    event.phaseId &&
    !phaseItems.some(({ value }) => value === event.phaseId)
  ) {
    phaseItems.push({ value: event.phaseId, label: 'Unknown phase' })
  }

  function changePhase(phaseId: string | null) {
    if (!phaseId || phaseId === NO_PHASE || phaseId === event.phaseId) {
      return
    }
    setPhaseError(undefined)
    updateEvent.mutate(
      { id: event.id, changes: { phaseId } },
      {
        onSuccess: (saved) =>
          toast.success(`The phase is now “${phaseName(saved.phaseId)}”.`),
        onError: (error) => setPhaseError(toEventError(error).message),
      },
    )
  }

  function archive() {
    archiveEvent.mutate(event.id, {
      onSuccess: () => {
        archived.current = true
        setIsArchiving(false)
        toast.success('The event is archived.')
      },
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/dashboard/events"
        className="paragraph-sm flex min-h-11 items-center gap-1.5 self-start text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Events
      </Link>

      <PageHeader
        eyebrow="Event"
        title={event.name}
        titleRef={headingRef}
        titleAddon={<EventStatusBadge archived={event.archived} />}
        description={
          <>
            {formatDateTime(event.startsAt)} – {formatDateTime(event.endsAt)} ·{' '}
            {event.location}
          </>
        }
        actions={
          editable && (
            <>
              <McButton
                variant="secondary"
                icon="leading"
                iconDefinition={<Pencil aria-hidden="true" />}
                onClick={() => setIsEditing(true)}
                className="min-h-11"
              >
                Edit
              </McButton>
              <McButton
                variant="secondary"
                destructive
                icon="leading"
                iconDefinition={<Archive aria-hidden="true" />}
                onClick={() => setIsArchiving(true)}
                className="min-h-11"
              >
                Archive
              </McButton>
            </>
          )
        }
      />

      {event.archived && (
        <McAlert
          variant="default"
          title="This event is archived"
          description="It stays readable, but it can no longer be changed."
        />
      )}

      <div className="flex flex-col gap-1.5">
        <span
          id={phaseLabelId}
          className="paragraph-xs font-semibold tracking-wider text-muted-foreground uppercase"
        >
          Phase
        </span>
        {phases === undefined && phasesFailed ? (
          <div className="flex flex-col items-start gap-3">
            <McAlert
              variant="destructive"
              title="The phases could not be loaded"
              description={phasesError}
            />
            <McButton
              variant="secondary"
              onClick={onRetryPhases}
              className="min-h-11"
            >
              Retry
            </McButton>
          </div>
        ) : phases === undefined ? (
          <>
            <output className="sr-only">Loading the phases</output>
            <McSkeleton
              rectangle
              height={44}
              className="w-full max-w-80"
              aria-hidden="true"
            />
          </>
        ) : editable ? (
          <McSelect
            items={phaseItems}
            value={event.phaseId ?? NO_PHASE}
            onValueChange={changePhase}
            disabled={updateEvent.isPending}
          >
            <McSelectTrigger
              aria-labelledby={phaseLabelId}
              className="min-h-11 w-full sm:w-80"
            >
              <McSelectValue />
            </McSelectTrigger>
            <McSelectContent>
              {phaseItems.map((item) => (
                <McSelectItem key={item.value} value={item.value}>
                  {item.label}
                </McSelectItem>
              ))}
            </McSelectContent>
          </McSelect>
        ) : (
          <p className="paragraph-md text-foreground">
            {phaseName(event.phaseId)}
          </p>
        )}
        {phaseError && (
          <McAlert
            variant="destructive"
            title="The phase was not changed"
            description={phaseError}
          />
        )}
      </div>

      {activeTab && (
        <McTabs
          value={activeTab}
          onValueChange={(value: EventTab) => onTabChange(value)}
        >
          <McTabsList variant="line">
            {tabs.map(({ id, label }) => (
              <McTabsTrigger key={id} value={id} className="min-h-11 gap-2">
                {label}
                {/* The space keeps the accessible name readable: "Teams 3", not "Teams3". */}
                {id !== 'overview' && panels[id]?.badge && ' '}
                {id !== 'overview' && panels[id]?.badge?.(event)}
              </McTabsTrigger>
            ))}
          </McTabsList>
          <McTabsPanel value="overview" className="pt-4">
            <EventOverview event={event} phaseName={phaseName(event.phaseId)}>
              {tabs.map(({ id }) => {
                const section =
                  id === 'overview' ? undefined : panels[id]?.overview
                return section ? (
                  <McCard key={id}>
                    {section(event, () => onTabChange(id))}
                  </McCard>
                ) : null
              })}
            </EventOverview>
          </McTabsPanel>
          {tabs.map(({ id }) => {
            const panel = id === 'overview' ? undefined : panels[id]
            return panel ? (
              <McTabsPanel key={id} value={id} className="pt-4">
                {panel.render(event)}
              </McTabsPanel>
            ) : null
          })}
        </McTabs>
      )}

      <EventFormDialog
        open={isEditing}
        onOpenChange={setIsEditing}
        phases={phases}
        event={event}
        onSaved={() => toast.success('The changes are saved.')}
      />
      <ConfirmDialog
        open={isArchiving}
        onOpenChange={(open) => {
          setIsArchiving(open)
          archiveEvent.reset()
        }}
        title={`Archive “${event.name}”?`}
        description="It leaves the active list and can no longer be edited, nor can its phase change. Archiving cannot be undone here."
        confirmLabel="Archive"
        onConfirm={archive}
        // Once archived, the Archive button is gone: focus lands on the heading instead.
        finalFocus={() => (archived.current ? headingRef.current : true)}
        isPending={archiveEvent.isPending}
        error={
          archiveEvent.isError
            ? toEventError(archiveEvent.error).message
            : undefined
        }
      />
    </div>
  )
}

function EventOverview({
  event,
  phaseName,
  children,
}: {
  event: HrEvent
  phaseName: string
  /** The other tabs' overview sections (EventTabPanel.overview). */
  children?: ReactNode
}) {
  const details = [
    { term: 'Starts', value: formatDateTime(event.startsAt) },
    { term: 'Ends', value: formatDateTime(event.endsAt) },
    { term: 'Location', value: event.location },
    { term: 'Phase', value: phaseName },
  ]
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <McCard>
        <dl className="grid gap-4 sm:grid-cols-2">
          {details.map(({ term, value }) => (
            <div key={term} className="flex flex-col gap-1">
              <dt className="paragraph-xs font-semibold tracking-wider text-muted-foreground uppercase">
                {term}
              </dt>
              <dd className="paragraph-md break-words text-foreground">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </McCard>
      <McCard className="gap-1.5">
        <section className="flex flex-col gap-1.5">
          <h2 className="header-xs text-foreground">Description</h2>
          {/* Plain text, never HTML: line breaks are kept by CSS. */}
          <p className="paragraph-sm break-words whitespace-pre-line text-muted-foreground">
            {event.description || 'No description.'}
          </p>
        </section>
      </McCard>
      {children}
    </div>
  )
}
