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
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import { toast } from '@/shared/components/ui/mc-sonner'
import { useCan } from '@/shared/hooks/use-can'
import { cn } from '@/shared/lib/utils'
import { toFormError } from '../api/mappers'
import {
  useArchiveForm,
  useCloseForm,
  useOpenForm,
  useSyncWebhook,
} from '../api/mutations'
import { useForm } from '../api/queries'
import { PURPOSE_LABELS } from '../lib/labels'
import { NEW_FIELD } from '../lib/selection'
import type { EventFormDetail, FormWorkflowOption } from '../types'
import { FormFieldEditor } from './FormFieldEditor'
import { FormFieldList } from './FormFieldList'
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
}

// The form builder (scope S7): fields on the left, the selected field's editor, a live preview, and the
// form's lifecycle (webhook, open, close). Members without events.create see it read-only.
export function FormBuilderPage({
  eventId,
  formId,
  eventArchived,
  workflows,
  queue,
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
}: {
  eventId: string
  eventArchived: boolean
  form: EventFormDetail
  workflows: FormWorkflowOption[] | undefined
  queue: ReactNode
}) {
  const canCreate = useCan('events.create')
  const editable = canCreate && !form.archived && !eventArchived
  // The first field is selected so the editor is never empty on arrival.
  const [selected, setSelected] = useState<string | undefined>(
    form.fields[0]?.id,
  )
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isLinkOpen, setIsLinkOpen] = useState(false)
  const [confirm, setConfirm] = useState<Confirm>()
  const openForm = useOpenForm(form.id)
  const closeForm = useCloseForm(form.id)
  const archiveForm = useArchiveForm(form.id)
  const syncWebhook = useSyncWebhook(form.id)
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
              {editable && (
                <McButton
                  variant="secondary"
                  icon="leading"
                  iconDefinition={<Settings aria-hidden="true" />}
                  onClick={() => setIsSettingsOpen(true)}
                  className="min-h-11"
                >
                  Settings
                </McButton>
              )}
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

      {/* Registrations only exist once the form has been opened: the route's queue is shown from then on. */}
      {form.status !== 'draft' && queue}

      {editable && !form.schemaLocked && (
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
            syncWebhook.isError ? toFormError(syncWebhook.error) : undefined
          }
        />
      )}

      {/* The fields, each opening its editor in place, beside the live preview (below it on narrower screens). */}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <FormFieldList
          form={form}
          selected={selectedField?.id ?? selected}
          onSelect={(next) =>
            // Clicking the open field closes its editor.
            setSelected((current) =>
              current === next && next !== NEW_FIELD ? undefined : next,
            )
          }
          editable={editable}
          editor={
            selected === NEW_FIELD || selectedField ? (
              <FormFieldEditor
                key={editorKey}
                form={form}
                field={selectedField}
                editable={editable}
                teamAllowed={teamAllowed}
                onDone={(field) => setSelected(field?.id ?? form.fields[0]?.id)}
              />
            ) : undefined
          }
        />
        <div className="xl:sticky xl:top-20">
          <FormPreview form={form} />
        </div>
      </div>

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

// Before a form opens it needs its MCID webhook: created by the API (sync) once MCID allows it, or linked by
// hand meanwhile. After a field change the webhook is synced again so its schema matches.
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
            : 'Not linked yet: the form cannot open without it.'}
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
