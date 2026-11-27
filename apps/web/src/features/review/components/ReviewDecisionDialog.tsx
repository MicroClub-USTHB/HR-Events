import { useState } from 'react'
import type { FormEvent } from 'react'
import { ChevronDown } from 'lucide-react'
import type { DecisionOutcome } from '@hr-event/contracts'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import {
  McDialog,
  McDialogClose,
  McDialogContent,
  McDialogDescription,
  McDialogFooter,
  McDialogHeader,
  McDialogTitle,
} from '@/shared/components/ui/mc-dialog'
import {
  McCollapsible,
  McCollapsibleContent,
  McCollapsibleTrigger,
} from '@/shared/components/ui/mc-collapsible'
import { toast } from '@/shared/components/ui/mc-sonner'
import { useCan } from '@/shared/hooks/use-can'
import { toReviewError } from '../api/mappers'
import { useDecideMutation } from '../api/mutations'
import type { ReviewQueueItem, ReviewWorkflowOption } from '../types'
import { DecisionFields, validateDecision } from './DecisionFields'
import type { DecisionErrors } from './DecisionFields'
import { SubmissionAnswersView } from './SubmissionAnswersView'
import { StatePill } from '@/shared/components/common/StatePill'

interface ReviewDecisionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  person: ReviewQueueItem | null
  workflow?: ReviewWorkflowOption
  onSuccess?: () => void
}

export function ReviewDecisionDialog({
  open,
  onOpenChange,
  person,
  workflow,
  onSuccess,
}: ReviewDecisionDialogProps) {
  if (!person) {
    return null
  }

  return (
    <McDialog open={open} onOpenChange={onOpenChange}>
      <McDialogContent className="max-h-[calc(100dvh-2rem)] w-[min(36rem,calc(100%-2rem))] overflow-y-auto">
        <DecisionForm
          person={person}
          workflow={workflow}
          onDone={() => {
            onOpenChange(false)
            onSuccess?.()
          }}
        />
      </McDialogContent>
    </McDialog>
  )
}

interface DecisionFormProps {
  person: ReviewQueueItem
  workflow?: ReviewWorkflowOption
  onDone: () => void
}

function DecisionForm({ person, workflow, onDone }: DecisionFormProps) {
  const canReadAnswers = useCan('events.responses.read')
  const [outcome, setOutcome] = useState<DecisionOutcome>('accepted')
  const [reason, setReason] = useState('')
  const [targetStageId, setTargetStageId] = useState<string>('')
  const [fieldErrors, setFieldErrors] = useState<DecisionErrors>({})
  const [formError, setFormError] = useState<string>()

  const decideMutation = useDecideMutation(person.eventId)

  // Find candidate stages for this outcome
  const matchingStages = (workflow?.stages ?? []).filter(
    (s) => s.kind === outcome,
  )

  function handleOutcomeChange(newOutcome: DecisionOutcome) {
    setOutcome(newOutcome)
    setTargetStageId('')
    setFieldErrors({})
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(undefined)
    const errors = validateDecision(
      outcome,
      reason,
      matchingStages,
      targetStageId,
    )
    if (errors.reason || errors.targetStageId) {
      setFieldErrors(errors)
      return
    }

    setFieldErrors({})

    try {
      await decideMutation.mutateAsync({
        eventPersonId: person.id,
        outcome,
        reason: reason.trim() ? reason.trim() : null,
        targetStageId: targetStageId || null,
      })
      toast.success(`Recorded ${outcome} decision for ${person.name}.`)
      onDone()
    } catch (error) {
      const { message, fields } = toReviewError(error)
      setFormError(message)
      setFieldErrors(fields)
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      <McDialogHeader>
        <McDialogTitle>Review decision</McDialogTitle>
        <McDialogDescription>
          Record a human decision for this person. The decision moves them along
          the workflow and is permanently tracked.
        </McDialogDescription>
      </McDialogHeader>

      {formError && (
        <McAlert
          variant="destructive"
          title="Decision could not be recorded"
          description={formError}
        />
      )}

      {/* Person Summary */}
      <div className="flex flex-col gap-1 rounded-md border border-border bg-card p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="header-xs text-foreground">{person.name}</p>
          {person.hasUnresolvedMismatch && (
            <StatePill tone="destructive">Identity mismatch</StatePill>
          )}
        </div>
        <p className="paragraph-sm text-muted-foreground">{person.email}</p>
        {(person.discordId || person.organization) && (
          <div className="paragraph-xs mt-1 flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground">
            {person.discordId && <span>Discord: {person.discordId}</span>}
            {person.organization && <span>Org: {person.organization}</span>}
          </div>
        )}
      </div>

      {person.sourceSubmissionId && canReadAnswers && (
        <McCollapsible className="flex flex-col gap-2">
          <McCollapsibleTrigger className="paragraph-sm flex min-h-11 items-center justify-between rounded-md border border-border px-3 py-2 font-medium text-foreground outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring [&[data-panel-open]>svg]:rotate-180">
            View application answers
            <ChevronDown
              className="size-4 text-muted-foreground transition-transform motion-reduce:transition-none"
              aria-hidden="true"
            />
          </McCollapsibleTrigger>
          <McCollapsibleContent>
            <SubmissionAnswersView submissionId={person.sourceSubmissionId} />
          </McCollapsibleContent>
        </McCollapsible>
      )}

      <DecisionFields
        outcome={outcome}
        onOutcomeChange={handleOutcomeChange}
        targetStages={matchingStages}
        targetStageId={targetStageId}
        onTargetStageChange={setTargetStageId}
        reason={reason}
        onReasonChange={(next) => {
          setReason(next)
          setFieldErrors((prev) => ({ ...prev, reason: undefined }))
        }}
        errors={fieldErrors}
      />

      <McDialogFooter className="pb-0">
        <McDialogClose
          render={
            <McButton
              type="button"
              variant="secondary"
              className="min-h-11"
              disabled={decideMutation.isPending}
            >
              Cancel
            </McButton>
          }
        />
        <McButton
          type="submit"
          isLoading={decideMutation.isPending}
          className="min-h-11"
          destructive={outcome === 'rejected'}
        >
          Confirm decision
        </McButton>
      </McDialogFooter>
    </form>
  )
}
