import { useNavigate } from '@tanstack/react-router'
import {
  Archive,
  Copy,
  ExternalLink,
  Link2,
  RefreshCw,
  Settings,
} from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { PageHeader } from '@/shared/components/common/PageHeader'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton, buttonVariants } from '@/shared/components/ui/mc-button'
import { McCard } from '@/shared/components/ui/mc-card'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import { toast } from '@/shared/components/ui/mc-sonner'
import { useCan } from '@/shared/hooks/use-can'
import { cn } from '@/shared/lib/utils'
import { toFormError } from '../api/mappers'
import {
  useArchiveForm,
  useCloseForm,
  useCreateFormField,
  useOpenForm,
  useSyncWebhook,
} from '../api/mutations'
import { useForm } from '../api/queries'
import { newFieldInput } from '../lib/palette'
import { PURPOSE_LABELS } from '../lib/labels'
import { NEW_FIELD } from '../lib/selection'
import type {
  EventFormDetail,
  FormFieldType,
  FormWorkflowOption,
} from '../types'
import { FieldPalette } from './FieldPalette'
import { FormFieldEditor } from './FormFieldEditor'
import { FormFieldList } from './FormFieldList'
import { FormEndpointPanel } from './FormEndpointPanel'
import { FormPreview } from './FormPreview'
import { FormSettingsDialog } from './FormSettingsDialog'
import { FormStatusBadge } from './FormStatusBadge'
import { LinkWebhookDialog } from './LinkWebhookDialog'

interface FormBuilderPageProps {
  eventId: string
  formId: string
  /** The forms of an archived event stay readable, but the API refuses every change. */
  eventArchived: boolean
  /** The event's workflows, from the route; undefined while they load. */
  workflows: FormWorkflowOption[] | undefined
  /** The route composes other features here (the registration outbox, issue #19). */
  queue?: ReactNode
  /** Which screen of the builder is open; the route keeps it in the URL. */
  view?: FormView
}

/** The builder's screens: build the fields, preview the form as people see it, and the form's settings. */
export type FormView = 'builder' | 'preview' | 'settings'

// The form builder (scope S7): fields on the left, the selected field's editor, a live preview, and the
// form's lifecycle (webhook, open, close). Members without events.create see it read-only.
export function FormBuilderPage({
  eventId,
  formId,
  eventArchived,
  workflows,
  queue,
  view = 'builder',
}: FormBuilderPageProps) {
  const form = useForm(formId)

  if (form.data === undefined) {
    return form.isError ? (
      <div className="flex flex-col items-start gap-3">
        <McAlert
          variant="destructive"
          title="The form could not be loaded"
          description={toFormError(form.error).message}
        />
        <McButton
          variant="secondary"
          isLoading={form.isFetching}
          onClick={() => void form.refetch()}
          className="min-h-11"
        >
          Retry
        </McButton>
      </div>
    ) : (
      <FormBuilderSkeleton />
    )
  }

  return (
    <FormBuilder
      eventId={eventId}
      eventArchived={eventArchived}
      form={form.data}
      workflows={workflows}
      queue={queue}
      view={view}
    />
  )
}

export function FormBuilderSkeleton() {
  return (
    <div
      className="flex flex-col gap-4"
      aria-busy="true"
      aria-label="Loading the form"
    >
      <McSkeleton rectangle height={72} className="w-full" />
      <div className="grid gap-4 lg:grid-cols-3">
        <McSkeleton rectangle height={320} className="w-full" />
        <McSkeleton rectangle height={320} className="w-full" />
        <McSkeleton rectangle height={320} className="w-full" />
      </div>
    </div>
  )
}

type Confirm = 'open' | 'close' | 'archive'

// The public page people submit through (route `/f/$slug`), served by this web app.
function PublicLinkActions({ slug }: { slug: string }) {
  const path = `/f/${slug}`

  async function copy() {
    try {
      await navigator.clipboard.writeText(
        new URL(path, window.location.origin).toString(),
      )
      toast.success('The public link is copied.')
    } catch {
      toast.error('The link could not be copied.')
    }
  }

  return (
    <>
      {/* mc-button's styles on a real <a>: it navigates, so it must be announced as a link. */}
      <a
        href={path}
        target="_blank"
        rel="noreferrer"
        className={cn(
          buttonVariants({ variant: 'secondary', icon: 'leading' }),
          'min-h-11',
        )}
      >
        <ExternalLink className="size-4" aria-hidden="true" />
        Open public form
      </a>
      <McButton
        variant="tertiary"
        icon="leading"
        iconDefinition={<Copy aria-hidden="true" />}
        onClick={() => void copy()}
        className="min-h-11"
      >
        Copy link
      </McButton>
    </>
  )
}

function FormBuilder({
  eventId,
  eventArchived,
  form,
  workflows,
  queue,
  view,
}: {
  eventId: string
  eventArchived: boolean
  form: EventFormDetail
  workflows: FormWorkflowOption[] | undefined
  queue: ReactNode
  view: FormView
}) {
  const canCreate = useCan('events.create')
  const editable = canCreate && !form.archived && !eventArchived
  // The first field is selected so the editor is never empty on arrival.
  const [selected, setSelected] = useState<string | undefined>(
    form.fields[0]?.id,
  )
  const [adding, setAdding] = useState<FormFieldType>()
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isLinkOpen, setIsLinkOpen] = useState(false)
  const [confirm, setConfirm] = useState<Confirm>()
  const openForm = useOpenForm(form.id)
  const closeForm = useCloseForm(form.id)
  const archiveForm = useArchiveForm(form.id)
  const syncWebhook = useSyncWebhook(form.id)
  const createField = useCreateFormField(form.id)
  const navigate = useNavigate()

  const selectedField =
    selected === NEW_FIELD || selected === undefined
      ? undefined
      : form.fields.find((field) => field.id === selected)
  // A deleted or vanished field falls back to the first one.
  const editorKey =
    selectedField?.id ?? (selected === NEW_FIELD ? NEW_FIELD : 'none')

  const confirmAction = {
    open: {
      mutation: openForm,
      title: `Open “${form.name}”?`,
      description:
        'People can submit it through its public link. Its fields, workflow and link are then fixed for good: closing it later does not unlock them.',
      label: 'Open the form',
      done: `“${form.name}” is open.`,
    },
    close: {
      mutation: closeForm,
      title: `Close “${form.name}”?`,
      description:
        'The public link stops accepting answers. Answers already sent are kept, and you can open it again later.',
      label: 'Close the form',
      done: `“${form.name}” is closed.`,
    },
    archive: {
      mutation: archiveForm,
      title: `Archive “${form.name}”?`,
      description:
        'The form leaves the event’s list and can no longer change. Archiving cannot be undone here.',
      label: 'Archive',
      done: `“${form.name}” is archived.`,
    },
  } as const
  const current = confirm ? confirmAction[confirm] : undefined

  // The palette adds a ready field of the chosen type and opens it in the properties panel.
  async function addField(type: FormFieldType) {
    setAdding(type)
    try {
      const saved = await createField.mutateAsync(
        newFieldInput(
          type,
          form.fields.map((field) => field.key),
        ),
      )
      toast.success(`“${saved.label}” is added.`)
      setSelected(saved.id)
    } catch (error) {
      toast.error(toFormError(error).message)
    } finally {
      setAdding(undefined)
    }
  }
  const teamAllowed =
    form.purpose === 'registration' &&
    workflows?.find((workflow) => workflow.id === form.workflowId)
      ?.forParticipants === true &&
    !form.fields.some((field) => field.type === 'team')

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={form.name}
        titleAddon={<FormStatusBadge status={form.status} />}
        description={
          <>
            {PURPOSE_LABELS[form.purpose]} · link{' '}
            <span className="font-mono">{form.slug}</span> ·{' '}
            {form.webhookLinked ? 'webhook linked' : 'no webhook yet'}
          </>
        }
        actions={
          (editable || form.status === 'open') && (
            <div className="flex flex-wrap gap-2">
              {form.status === 'open' && <PublicLinkActions slug={form.slug} />}
              {!editable ? null : form.status === 'open' ? (
                <McButton
                  variant="secondary"
                  onClick={() => setConfirm('close')}
                  className="min-h-11"
                >
                  Close
                </McButton>
              ) : (
                <McButton
                  onClick={() => setConfirm('open')}
                  className="min-h-11"
                >
                  {form.status === 'closed' ? 'Reopen' : 'Open'}
                </McButton>
              )}
              {editable && form.status !== 'open' && (
                <McButton
                  variant="tertiary"
                  icon="leading"
                  iconDefinition={<Archive aria-hidden="true" />}
                  onClick={() => setConfirm('archive')}
                  className="min-h-11"
                >
                  Archive
                </McButton>
              )}
            </div>
          )
        }
      />

      {eventArchived && !form.archived && (
        <McAlert
          variant="default"
          title="This event is archived"
          description="Its forms stay readable but can no longer change."
        />
      )}
      {form.archived && (
        <McAlert
          variant="default"
          title="This form is archived"
          description="It stays readable but can no longer change."
        />
      )}
      {!form.archived && form.status === 'open' && (
        <McAlert
          variant="default"
          title="Registration is open"
          description="People are using this form. Its fields, options and link are registered on the MCID webhook and cannot change: only labels and help text can be edited, and a field can be made optional."
        />
      )}
      {!form.archived && form.status === 'closed' && (
        <McAlert
          variant="default"
          title="The form is closed"
          description="It was opened before, so its fields, options and link stay fixed. Reopen it to accept answers again."
        />
      )}

      {view === 'builder' && (
        // Palette, the fields (the canvas), and the selected field's properties; stacked on narrower screens.
        <div className="grid items-start gap-6 xl:grid-cols-[13rem_minmax(0,1fr)_minmax(0,24rem)]">
          <FieldPalette
            onAdd={(type) => void addField(type)}
            disabled={!editable || form.schemaLocked}
            disabledReason={
              form.schemaLocked
                ? 'This form was opened, so its fields are fixed. Duplicate it to change them.'
                : !editable
                  ? 'You can read this form but not change it.'
                  : undefined
            }
            teamAllowed={teamAllowed}
            adding={adding}
          />
          <FormFieldList
            form={form}
            selected={selectedField?.id ?? selected}
            onSelect={(next) =>
              // Clicking the open field closes its properties.
              setSelected((current) =>
                current === next && next !== NEW_FIELD ? undefined : next,
              )
            }
            editable={editable}
          />
          <div className="xl:sticky xl:top-20">
            {selected === NEW_FIELD || selectedField ? (
              <McCard className="flex-col gap-0 p-0">
                <FormFieldEditor
                  key={editorKey}
                  form={form}
                  field={selectedField}
                  editable={editable}
                  teamAllowed={teamAllowed}
                  onDone={(field) =>
                    setSelected(field?.id ?? form.fields[0]?.id)
                  }
                />
              </McCard>
            ) : (
              <p className="paragraph-sm rounded-xl border border-dashed border-border p-5 text-muted-foreground">
                Pick a field to edit its properties, or add one from the
                palette.
              </p>
            )}
          </div>
        </div>
      )}

      {view === 'preview' && <PreviewView form={form} />}

      {view === 'settings' && (
        <div className="flex flex-col gap-6">
          <SettingsSummary
            form={form}
            workflows={workflows}
            editable={editable}
            onEdit={() => setIsSettingsOpen(true)}
          />
          <FormEndpointPanel form={form} />
          {/* Registrations only exist once the form has been opened: the route's queue is shown from then on. */}
          {form.status !== 'draft' && queue}
          {editable && !form.schemaLocked && (
            <details className="rounded-xl border border-border bg-card px-5 py-3">
              <summary className="paragraph-sm cursor-pointer font-medium text-foreground">
                Advanced: MCID webhook
              </summary>
              <div className="pt-3">
                <WebhookSection
                  form={form}
                  onLink={() => setIsLinkOpen(true)}
                  onSync={() =>
                    syncWebhook.mutate(undefined, {
                      onSuccess: () => toast.success('The webhook is synced.'),
                    })
                  }
                  isSyncing={syncWebhook.isPending}
                  syncError={
                    syncWebhook.isError
                      ? toFormError(syncWebhook.error)
                      : undefined
                  }
                />
              </div>
            </details>
          )}
        </div>
      )}

      <FormSettingsDialog
        open={isSettingsOpen}
        onOpenChange={setIsSettingsOpen}
        eventId={eventId}
        form={form}
        workflows={workflows}
        onSaved={() => toast.success('The changes are saved.')}
      />
      <LinkWebhookDialog
        open={isLinkOpen}
        onOpenChange={setIsLinkOpen}
        form={form}
      />
      <ConfirmDialog
        open={current !== undefined}
        onOpenChange={(open) => {
          if (!open) {
            current?.mutation.reset()
            setConfirm(undefined)
          }
        }}
        title={current?.title ?? ''}
        description={current?.description ?? ''}
        confirmLabel={current?.label ?? ''}
        onConfirm={() => {
          if (!confirm || !current) {
            return
          }
          current.mutation.mutate(undefined, {
            onSuccess: () => {
              setConfirm(undefined)
              toast.success(current.done)
              if (confirm === 'archive') {
                void navigate({
                  to: '/dashboard/events/$eventId',
                  params: { eventId },
                  search: { tab: 'forms' },
                })
              }
            },
          })
        }}
        isPending={current?.mutation.isPending}
        error={
          current?.mutation.isError
            ? toFormError(current.mutation.error).message
            : undefined
        }
      />
    </div>
  )
}

interface WebhookSectionProps {
  form: EventFormDetail
  onLink: () => void
  onSync: () => void
  isSyncing: boolean
  syncError: ReturnType<typeof toFormError> | undefined
}

// Opening a form creates its MCID webhook by itself, so HR never has to. This is for the rare cases: syncing it
// again after the fields changed, or linking one an admin created by hand when MCID cannot create it.
function WebhookSection({
  form,
  onLink,
  onSync,
  isSyncing,
  syncError,
}: WebhookSectionProps) {
  return (
    <section
      aria-label="MCID webhook"
      className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5"
    >
      <div className="flex flex-col gap-1">
        <h2 className="header-xs text-foreground">MCID webhook</h2>
        <p className="paragraph-sm text-muted-foreground">
          {form.webhookLinked
            ? 'Linked. Answers to this form go to it. Sync it again after changing the fields.'
            : 'Not created yet. It is created automatically when you open the form.'}
        </p>
      </div>
      {syncError && (
        <McAlert
          variant={syncError.unavailable ? 'default' : 'destructive'}
          title={
            syncError.unavailable
              ? 'Link the webhook by hand for now'
              : 'The webhook was not synced'
          }
          description={syncError.message}
        />
      )}
      <div className="flex flex-wrap gap-2">
        <McButton
          variant="secondary"
          icon="leading"
          iconDefinition={<RefreshCw aria-hidden="true" />}
          isLoading={isSyncing}
          onClick={onSync}
          className="min-h-11"
        >
          Sync with MCID
        </McButton>
        <McButton
          variant="secondary"
          icon="leading"
          iconDefinition={<Link2 aria-hidden="true" />}
          onClick={onLink}
          className="min-h-11"
        >
          {form.webhookLinked ? 'Link another webhook' : 'Link by hand'}
        </McButton>
      </div>
    </section>
  )
}

const PREVIEW_WIDTHS = {
  desktop: 'max-w-2xl',
  phone: 'max-w-sm',
} as const
type PreviewWidth = keyof typeof PREVIEW_WIDTHS

// The Preview screen: the form as people see it, at desktop or phone width.
function PreviewView({ form }: { form: EventFormDetail }) {
  const [width, setWidth] = useState<PreviewWidth>('desktop')
  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-wrap items-center gap-2">
        <legend className="sr-only">Preview width</legend>
        {(Object.keys(PREVIEW_WIDTHS) as PreviewWidth[]).map((name) => (
          <McButton
            key={name}
            size="sm"
            variant={width === name ? 'primary' : 'secondary'}
            aria-pressed={width === name}
            onClick={() => setWidth(name)}
            className="min-h-9"
          >
            {name === 'desktop' ? 'Desktop' : 'Phone'}
          </McButton>
        ))}
      </fieldset>
      <div className={cn('mx-auto w-full', PREVIEW_WIDTHS[width])}>
        <FormPreview form={form} />
      </div>
    </div>
  )
}

// What the form is, at a glance, and the way to change it (the dialog holds the editing).
function SettingsSummary({
  form,
  workflows,
  editable,
  onEdit,
}: {
  form: EventFormDetail
  workflows: FormWorkflowOption[] | undefined
  editable: boolean
  onEdit: () => void
}) {
  const workflowName = form.workflowId
    ? (workflows?.find((workflow) => workflow.id === form.workflowId)?.name ??
      (workflows ? 'Unknown workflow' : 'Loading…'))
    : 'No workflow'
  const rows = [
    { term: 'Kind', value: PURPOSE_LABELS[form.purpose] },
    { term: 'Name', value: form.name },
    { term: 'Link', value: `/f/${form.slug}`, mono: true },
    { term: 'Workflow', value: workflowName },
    { term: 'Description', value: form.description || 'No description' },
  ]
  return (
    <section
      aria-label="Form settings"
      className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="header-xs text-foreground">Settings</h2>
        {editable && (
          <McButton
            variant="secondary"
            icon="leading"
            iconDefinition={<Settings aria-hidden="true" />}
            onClick={onEdit}
            className="min-h-11"
          >
            Edit settings
          </McButton>
        )}
      </div>
      <dl className="grid gap-4 sm:grid-cols-2">
        {rows.map(({ term, value, mono }) => (
          <div key={term} className="flex min-w-0 flex-col gap-1">
            <dt className="paragraph-xs font-medium text-muted-foreground">
              {term}
            </dt>
            <dd
              className={cn(
                'paragraph-sm break-words whitespace-pre-line text-foreground',
                mono && 'font-mono',
              )}
            >
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
