import { Eye, Send } from 'lucide-react'
import { useRef, useState } from 'react'
import type { RefObject } from 'react'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { toast } from '@/shared/components/ui/mc-sonner'
import { toEmailSendError } from '../api/mappers'
import { usePreviewSend, useSendEmails } from '../api/mutations'
import { countOf } from '../lib/deliveries'
import { KIND_DESCRIPTIONS, KIND_LABELS } from '../lib/labels'
import { TEMPLATE_KINDS } from '../types'
import type {
  SendOutcome,
  SendTarget,
  SendWorkflowOption,
  TemplateKind,
} from '../types'
import { LabelledSelect } from './LabelledSelect'
import { SendPreviewCard } from './SendPreviewCard'

interface EmailComposerProps {
  eventId: string
  /** The event's workflows, from the route; undefined while they load or when they failed. */
  workflows: readonly SendWorkflowOption[] | undefined
  workflowsFailed: boolean
  /** Called once a send is queued, with the kind sent, so its deliveries can be shown. */
  onSent: (kind: TemplateKind) => void
  /** Where focus goes after a send: the Send button is disabled by then. */
  focusAfterSend: RefObject<HTMLElement | null>
}

const kindItems = TEMPLATE_KINDS.map((kind) => ({
  value: kind,
  label: KIND_LABELS[kind],
}))

const sameTarget = (a: SendTarget | undefined, b: SendTarget | undefined) =>
  a !== undefined &&
  b !== undefined &&
  a.eventId === b.eventId &&
  a.workflowId === b.workflowId &&
  a.kind === b.kind

function outcomeMessage({ queued, alreadySent, skippedStaff }: SendOutcome) {
  const parts = [
    queued === 0
      ? 'Nothing new to queue.'
      : `${countOf(queued, 'email', 'emails')} queued.`,
  ]
  if (alreadySent > 0) {
    parts.push(
      `${countOf(alreadySent, 'person', 'people')} already received it.`,
    )
  }
  if (skippedStaff > 0) {
    parts.push(
      `${countOf(skippedStaff, 'staff member', 'staff members')} left out: staff never get this email.`,
    )
  }
  return parts.join(' ')
}

// Pick the workflow and the email, preview who gets it, then send after confirming the exact count (S14).
export function EmailComposer({
  eventId,
  workflows,
  workflowsFailed,
  onSent,
  focusAfterSend,
}: EmailComposerProps) {
  const [pickedWorkflowId, setPickedWorkflowId] = useState<string | null>(null)
  const [kind, setKind] = useState<TemplateKind>('accepted')
  const [isConfirming, setIsConfirming] = useState(false)
  const preview = usePreviewSend()
  const send = useSendEmails()
  const sent = useRef(false)

  // A single workflow is chosen for HR; a choice that no longer exists is dropped.
  const workflowId =
    workflows?.find(({ id }) => id === pickedWorkflowId)?.id ??
    (workflows?.length === 1 ? (workflows[0]?.id ?? null) : null)
  const target: SendTarget | undefined = workflowId
    ? { eventId, workflowId, kind }
    : undefined
  // A preview only stands for the choice it was made for: changing the workflow or the email hides it.
  const isCurrent = sameTarget(preview.variables, target)
  const shownPreview = isCurrent ? preview.data : undefined
  const recipientCount = shownPreview?.recipientCount ?? 0
  const kindLabel = KIND_LABELS[kind].toLowerCase()

  const workflowHint =
    workflows === undefined
      ? workflowsFailed
        ? 'The workflows could not be loaded. Reload the page.'
        : 'Loading the workflows…'
      : workflows.length === 0
        ? 'This event has no workflow yet. Create one in the Workflows tab first.'
        : 'Its people at the stage matching the email receive it.'

  function confirmSend() {
    if (!target) {
      return
    }
    send.mutate(target, {
      onSuccess: (outcome) => {
        sent.current = true
        setIsConfirming(false)
        preview.reset()
        onSent(target.kind)
        toast.success(outcomeMessage(outcome))
      },
    })
  }

  return (
    <div className="flex flex-col gap-4">
      {/* The two choices and the two actions on one row on a wide screen. */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-start">
        <LabelledSelect
          label="Workflow"
          items={(workflows ?? []).map(({ id, name }) => ({
            value: id,
            label: name,
          }))}
          value={workflowId}
          placeholder="Pick a workflow"
          onChange={setPickedWorkflowId}
          disabled={workflows === undefined || workflows.length === 0}
          hint={workflowHint}
        />
        <LabelledSelect
          label="Email"
          items={kindItems}
          value={kind}
          onChange={setKind}
          hint={KIND_DESCRIPTIONS[kind]}
        />
        <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-1 lg:pt-6.5">
          <McButton
            variant="secondary"
            icon="leading"
            iconDefinition={<Eye aria-hidden="true" />}
            disabled={!target}
            isLoading={preview.isPending}
            onClick={() => {
              if (target) {
                preview.mutate(target)
              }
            }}
            className="min-h-11"
          >
            Preview
          </McButton>
          <McButton
            icon="leading"
            iconDefinition={<Send aria-hidden="true" />}
            disabled={recipientCount === 0 || preview.isPending}
            onClick={() => {
              send.reset()
              sent.current = false
              setIsConfirming(true)
            }}
            className="min-h-11"
          >
            Send
          </McButton>
        </div>
      </div>
      {!shownPreview && (
        <p className="paragraph-sm text-muted-foreground">
          Preview first: Send needs the recipient count.
        </p>
      )}

      {preview.isPending && (
        <output aria-busy="true" className="paragraph-sm text-muted-foreground">
          Counting the recipients…
        </output>
      )}
      {isCurrent && preview.isError && (
        <McAlert
          variant="destructive"
          title="The preview did not work"
          description={toEmailSendError(preview.error)}
        />
      )}
      {shownPreview && <SendPreviewCard preview={shownPreview} />}

      <ConfirmDialog
        open={isConfirming}
        onOpenChange={setIsConfirming}
        title={`Send the ${kindLabel} email to ${countOf(recipientCount, 'recipient', 'recipients')}?`}
        description={`Exactly ${countOf(recipientCount, 'person', 'people')} will receive it. An email cannot be called back once it has gone out.`}
        confirmLabel={`Send to ${countOf(recipientCount, 'recipient', 'recipients')}`}
        onConfirm={confirmSend}
        isPending={send.isPending}
        error={send.isError ? toEmailSendError(send.error) : undefined}
        finalFocus={() => (sent.current ? focusAfterSend.current : true)}
      />
    </div>
  )
}
