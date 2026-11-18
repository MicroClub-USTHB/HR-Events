import { useState, useId } from 'react'
import type { FormEvent } from 'react'
import { Check, Clock, X, ChevronDown, ChevronUp } from 'lucide-react'
import type { DecisionOutcome } from '@hr-event/contracts'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McBadge } from '@/shared/components/ui/mc-badge'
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
  McSelect,
  McSelectContent,
  McSelectItem,
  McSelectTrigger,
  McSelectValue,
} from '@/shared/components/ui/mc-select'
import { McTextarea } from '@/shared/components/ui/mc-textarea'
import { toast } from '@/shared/components/ui/mc-sonner'
import { useCan } from '@/shared/hooks/use-can'
import { toReviewError } from '../api/mappers'
import { useDecideMutation } from '../api/mutations'
import type { ReviewQueueItem, ReviewWorkflowOption } from '../types'
import { SubmissionAnswersView } from './SubmissionAnswersView'

const MAX_REASON_LENGTH = 1000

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
  const [showAnswers, setShowAnswers] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string>()

  const targetStageLabelId = useId()
  const decideMutation = useDecideMutation(person.eventId)

  // Find candidate stages for this outcome
  const matchingStages = (workflow?.stages ?? []).filter(
    (s) => s.kind === outcome,
  )
  const hasMultipleTargetStages = matchingStages.length > 1

  function handleOutcomeChange(newOutcome: DecisionOutcome) {
    setOutcome(newOutcome)
    setTargetStageId('')
    setFieldErrors((prev) => {
      const next = { ...prev }
      delete next.reason
      delete next.targetStageId
      return next
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(undefined)
    const errors: Record<string, string> = {}

    // Validation: reason is mandatory for rejection
    if (outcome === 'rejected' && !reason.trim()) {
      errors.reason = 'A reason is required when rejecting a person.'
    }

    if (reason.length > MAX_REASON_LENGTH) {
      errors.reason = `Reason must not exceed ${MAX_REASON_LENGTH} characters.`
    }

    if (hasMultipleTargetStages && !targetStageId) {
      errors.targetStageId = 'Please select a target stage for this outcome.'
    }

    if (Object.keys(errors).length > 0) {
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
      setFieldErrors(fields as Record<string, string>)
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
            <McBadge variant="destructive">Identity mismatch</McBadge>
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

      {/* Submission answers collapsible */}
      {person.sourceSubmissionId && canReadAnswers && (
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => setShowAnswers(!showAnswers)}
            className="paragraph-sm flex min-h-11 items-center justify-between rounded-md border border-border px-3 py-2 text-foreground transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-expanded={showAnswers}
          >
            <span className="font-medium">View application answers</span>
            {showAnswers ? (
              <ChevronUp className="size-4 text-muted-foreground" />
            ) : (
              <ChevronDown className="size-4 text-muted-foreground" />
            )}
          </button>
          {showAnswers && (
            <SubmissionAnswersView submissionId={person.sourceSubmissionId} />
          )}
        </div>
      )}

      {/* Outcome Radio Options */}
      <fieldset className="flex flex-col gap-2">
        <legend className="paragraph-sm font-medium text-foreground">
          Decision outcome <span className="text-destructive">*</span>
        </legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <label
            className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${
              outcome === 'accepted'
                ? 'border-primary bg-primary/5 text-foreground'
                : 'border-border bg-card text-muted-foreground hover:bg-muted/50'
            }`}
          >
            <input
              type="radio"
              name="outcome"
              value="accepted"
              checked={outcome === 'accepted'}
              onChange={() => handleOutcomeChange('accepted')}
              className="sr-only"
            />
            <div
              className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
                outcome === 'accepted'
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border'
              }`}
            >
              {outcome === 'accepted' && <Check className="size-3.5" />}
            </div>
            <div className="flex flex-col">
              <span className="paragraph-sm font-medium">Accept</span>
              <span className="paragraph-xs text-muted-foreground">
                Issues QR
              </span>
            </div>
          </label>

          <label
            className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${
              outcome === 'waitlisted'
                ? 'border-primary bg-primary/5 text-foreground'
                : 'border-border bg-card text-muted-foreground hover:bg-muted/50'
            }`}
          >
            <input
              type="radio"
              name="outcome"
              value="waitlisted"
              checked={outcome === 'waitlisted'}
              onChange={() => handleOutcomeChange('waitlisted')}
              className="sr-only"
            />
            <div
              className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
                outcome === 'waitlisted'
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border'
              }`}
            >
              {outcome === 'waitlisted' && <Clock className="size-3.5" />}
            </div>
            <div className="flex flex-col">
              <span className="paragraph-sm font-medium">Waitlist</span>
              <span className="paragraph-xs text-muted-foreground">
                Reserve pool
              </span>
            </div>
          </label>

          <label
            className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${
              outcome === 'rejected'
                ? 'border-destructive bg-destructive/5 text-foreground'
                : 'border-border bg-card text-muted-foreground hover:bg-muted/50'
            }`}
          >
            <input
              type="radio"
              name="outcome"
              value="rejected"
              checked={outcome === 'rejected'}
              onChange={() => handleOutcomeChange('rejected')}
              className="sr-only"
            />
            <div
              className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
                outcome === 'rejected'
                  ? 'border-destructive bg-destructive text-destructive-foreground'
                  : 'border-border'
              }`}
            >
              {outcome === 'rejected' && <X className="size-3.5" />}
            </div>
            <div className="flex flex-col">
              <span className="paragraph-sm font-medium">Reject</span>
              <span className="paragraph-xs text-muted-foreground">
                Reason req.
              </span>
            </div>
          </label>
        </div>
      </fieldset>

      {/* Target Stage selector when multiple stages exist for that kind */}
      {hasMultipleTargetStages && (
        <div className="flex flex-col gap-1.5">
          <span
            id={targetStageLabelId}
            className="paragraph-sm font-medium text-foreground"
          >
            Target stage <span className="text-destructive">*</span>
          </span>
          <McSelect
            items={matchingStages.map((s) => ({
              value: s.id,
              label: s.name,
            }))}
            value={targetStageId}
            onValueChange={(val) => setTargetStageId(val ?? '')}
          >
            <McSelectTrigger
              aria-labelledby={targetStageLabelId}
              className="min-h-11 w-full"
            >
              <McSelectValue placeholder="Select target stage" />
            </McSelectTrigger>
            <McSelectContent>
              {matchingStages.map((s) => (
                <McSelectItem key={s.id} value={s.id}>
                  {s.name}
                </McSelectItem>
              ))}
            </McSelectContent>
          </McSelect>
          {fieldErrors.targetStageId && (
            <p className="paragraph-xs text-destructive">
              {fieldErrors.targetStageId}
            </p>
          )}
        </div>
      )}

      {/* Reason textarea */}
      <div className="flex flex-col gap-1.5">
        <McTextarea
          id="decision-reason"
          label={
            <span>
              Reason{' '}
              {outcome === 'rejected' ? (
                <span className="text-destructive">* (required)</span>
              ) : (
                <span className="text-muted-foreground">(optional)</span>
              )}
            </span>
          }
          placeholder={
            outcome === 'rejected'
              ? 'Provide a reason for the rejection...'
              : 'Add an optional note explaining the decision...'
          }
          value={reason}
          onChange={(e) => {
            setReason(e.target.value)
            if (fieldErrors.reason) {
              setFieldErrors((prev) => {
                const next = { ...prev }
                delete next.reason
                return next
              })
            }
          }}
          error={fieldErrors.reason}
          maxLength={MAX_REASON_LENGTH}
          rows={3}
          addonBottom={
            <span className="paragraph-xs text-muted-foreground">
              {reason.length}/{MAX_REASON_LENGTH}
            </span>
          }
        />
      </div>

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
