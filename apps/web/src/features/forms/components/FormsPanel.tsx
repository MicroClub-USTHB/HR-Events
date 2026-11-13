import { Link, useNavigate } from '@tanstack/react-router'
import { ClipboardList, Plus } from 'lucide-react'
import { useId, useState } from 'react'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { McCard } from '@/shared/components/ui/mc-card'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import { toast } from '@/shared/components/ui/mc-sonner'
import { useCan } from '@/shared/hooks/use-can'
import { toFormError } from '../api/mappers'
import { useForms } from '../api/queries'
import { PURPOSE_LABELS } from '../lib/labels'
import type { EventForm, FormWorkflowOption } from '../types'
import { FormSettingsDialog } from './FormSettingsDialog'
import { FormStatusBadge } from './FormStatusBadge'

interface FormsPanelProps {
  eventId: string
  /** The forms of an archived event stay readable, but the API refuses every change. */
  eventArchived: boolean
  /** The event's workflows, from the route; undefined while they load. */
  workflows: FormWorkflowOption[] | undefined
}

// The Forms tab of an event (scope S7): its registration and other forms.
export function FormsPanel({
  eventId,
  eventArchived,
  workflows,
}: FormsPanelProps) {
  const forms = useForms(eventId)
  // Cosmetic: the API refuses every change without events.create.
  const editable = useCan('events.create') && !eventArchived
  const [isCreating, setIsCreating] = useState(false)
  const navigate = useNavigate()
  const headingId = useId()

  const newFormButton = (
    <McButton
      icon="leading"
      iconDefinition={<Plus aria-hidden="true" />}
      onClick={() => setIsCreating(true)}
      className="min-h-11"
    >
      New form
    </McButton>
  )

  return (
    <section className="flex flex-col gap-4" aria-labelledby={headingId}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={headingId} className="header-xs text-foreground">
          Forms
        </h2>
        {/* The empty state carries its own button. */}
        {editable &&
          forms.data !== undefined &&
          forms.data.length > 0 &&
          newFormButton}
      </div>

      {forms.data === undefined ? (
        forms.isError ? (
          <div className="flex flex-col items-start gap-3">
            <McAlert
              variant="destructive"
              title="The forms could not be loaded"
              description={toFormError(forms.error).message}
            />
            <McButton
              variant="secondary"
              isLoading={forms.isFetching}
              onClick={() => void forms.refetch()}
              className="min-h-11"
            >
              Retry
            </McButton>
          </div>
        ) : (
          <McSkeleton
            rectangle
            height={160}
            className="w-full"
            aria-busy="true"
            aria-label="Loading the forms"
          />
        )
      ) : forms.data.length === 0 ? (
        <EmptyState
          icon={<ClipboardList />}
          title="No forms yet"
          description="A registration form lets people sign up; other forms collect feedback or applications."
          action={editable ? newFormButton : undefined}
        />
      ) : (
        <FormList eventId={eventId} forms={forms.data} />
      )}

      <FormSettingsDialog
        open={isCreating}
        onOpenChange={setIsCreating}
        eventId={eventId}
        workflows={workflows}
        onSaved={(form) => {
          toast.success(`“${form.name}” is created. Add its fields next.`)
          // A new form is built right away: the builder takes over.
          void navigate({
            to: '/dashboard/events/$eventId/forms/$formId',
            params: { eventId, formId: form.id },
          })
        }}
      />
    </section>
  )
}

interface FormListProps {
  eventId: string
  forms: EventForm[]
}

function FormList({ eventId, forms }: FormListProps) {
  return (
    <McCard>
      <ul className="flex flex-col divide-y divide-border">
        {forms.map((form) => (
          <li key={form.id} className="py-3 first:pt-0 last:pb-0">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                {/* 44px tall: on a phone this link is the only way into the builder. */}
                <Link
                  to="/dashboard/events/$eventId/forms/$formId"
                  params={{ eventId, formId: form.id }}
                  className="paragraph-md inline-flex min-h-11 items-center rounded-sm font-medium break-words text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {form.name}
                </Link>
                <FormStatusBadge status={form.status} />
              </div>
              <p className="paragraph-sm break-words text-muted-foreground">
                {PURPOSE_LABELS[form.purpose]} · link{' '}
                <span className="font-mono">{form.slug}</span> ·{' '}
                {form.webhookLinked ? 'webhook linked' : 'no webhook yet'}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </McCard>
  )
}
