import { useState, useId } from 'react'
import type { FormEvent } from 'react'
import { Check, Clock, X, AlertCircle, CheckCircle2 } from 'lucide-react'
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
import { toBulkSummary, toReviewError } from '../api/mappers'
import { useDecideBulkMutation } from '../api/mutations'
import type {
  BulkDecisionSummary,
  ReviewQueueItem,
  ReviewWorkflowOption,
} from '../types'

const MAX_REASON_LENGTH = 1000

interface ReviewBulkDecisionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  eventId: string
  selectedPeople: ReviewQueueItem[]
  workflow?: ReviewWorkflowOption
  onComplete: () => void
}

export function ReviewBulkDecisionDialog({
  open,
  onOpenChange,
  eventId,
  selectedPeople,
  workflow,
  onComplete,
}: ReviewBulkDecisionDialogProps) {
  const [outcome, setOutcome] = useState<DecisionOutcome>('accepted')
  const [reason, setReason] = useState('')
  const [targetStageId, setTargetStageId] = useState<string>('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [generalError, setGeneralError] = useState<string>()
  const [summary, setSummary] = useState<BulkDecisionSummary | null>(null)

  const targetStageLabelId = useId()
  const decideBulkMutation = useDecideBulkMutation(eventId)

  // Matching candidate stages
  const matchingStages = (workflow?.stages ?? []).filter(
    (s) => s.kind === outcome,
  )
  const hasMultipleTargetStages = matchingStages.length > 1

  function resetState() {
    setOutcome('accepted')
    setReason('')
    setTargetStageId('')
    setFieldErrors({})
    setGeneralError(undefined)
    setSummary(null)
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      const hadSummary = summary !== null
      resetState()
      if (hadSummary) {
        onComplete()
      }
    }
    onOpenChange(nextOpen)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setGeneralError(undefined)
    const errors: Record<string, string> = {}

    if (outcome === 'rejected' && !reason.trim()) {
      errors.reason = 'A reason is required when rejecting people in bulk.'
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

    const items = selectedPeople.map((person) => ({
      eventPersonId: person.id,
      outcome,
      reason: reason.trim() ? reason.trim() : null,
      targetStageId: targetStageId || null,
    }))

    const namesById: Record<string, string> = {}
    for (const person of selectedPeople) {
      namesById[person.id] = person.name
    }

    try {
      const response = await decideBulkMutation.mutateAsync({ items })
      const bulkSummary = toBulkSummary({ items }, response, namesById)
      setSummary(bulkSummary)
    } catch (error) {
      const { message, fields } = toReviewError(error)
      setGeneralError(message)
      setFieldErrors(fields as Record<string, string>)
    }
  }

  function handleDone() {
    handleOpenChange(false)
    onComplete()
  }

  return (
    <McDialog open={open} onOpenChange={handleOpenChange}>
      <McDialogContent className="max-h-[calc(100dvh-2rem)] w-[min(38rem,calc(100%-2rem))] overflow-y-auto">
        {summary ? (
          <div className="flex flex-col gap-4">
            <McDialogHeader>
              <McDialogTitle>Bulk decision results</McDialogTitle>
              <McDialogDescription>
                Decisions have been recorded. One failure never blocks other
                items.
              </McDialogDescription>
            </McDialogHeader>

            <div className="flex flex-wrap items-center gap-2">
              <McBadge variant="primary" size="md">
                {summary.succeeded} succeeded
              </McBadge>
              {summary.failed > 0 && (
                <McBadge variant="destructive" size="md">
                  {summary.failed} failed
                </McBadge>
              )}
            </div>

            <div className="flex max-h-72 flex-col gap-2 overflow-y-auto rounded-md border border-border bg-card p-3">
              {summary.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 border-b border-border/50 py-2 last:border-b-0"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="paragraph-sm font-medium text-foreground">
                      {item.name}
                    </span>
                    {item.error && (
                      <span className="paragraph-xs text-destructive">
                        {item.error}
                      </span>
                    )}
                  </div>
                  <div className="shrink-0">
                    {item.ok ? (
                      <span className="inline-flex items-center gap-1 text-primary">
                        <CheckCircle2 className="size-4" />
                        <span className="paragraph-xs font-semibold capitalize">
                          {item.outcome}
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-destructive">
                        <AlertCircle className="size-4" />
                        <span className="paragraph-xs font-semibold">
                          Failed
                        </span>
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <McDialogFooter className="pb-0">
              <McButton onClick={handleDone} className="min-h-11">
                Done
              </McButton>
            </McDialogFooter>
          </div>
        ) : (
          <form
            noValidate
            onSubmit={handleSubmit}
            className="flex flex-col gap-4"
          >
            <McDialogHeader>
              <McDialogTitle>
                Bulk review decisions ({selectedPeople.length})
              </McDialogTitle>
              <McDialogDescription>
                Record the same decision for all {selectedPeople.length}{' '}
                selected people. Each person is moved along the workflow.
              </McDialogDescription>
            </McDialogHeader>

            {generalError && (
              <McAlert
                variant="destructive"
                title="Bulk decision could not be processed"
                description={generalError}
              />
            )}

            <div className="flex flex-col gap-1 rounded-md border border-border bg-muted/40 p-3">
              <span className="paragraph-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Selected candidates ({selectedPeople.length})
              </span>
              <p className="paragraph-sm text-foreground">
                {selectedPeople
                  .slice(0, 5)
                  .map((p) => p.name)
                  .join(', ')}
                {selectedPeople.length > 5 &&
                  ` and ${selectedPeople.length - 5} more...`}
              </p>
            </div>

            {/* Outcome radio */}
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
                    name="bulk-outcome"
                    value="accepted"
                    checked={outcome === 'accepted'}
                    onChange={() => {
                      setOutcome('accepted')
                      setTargetStageId('')
                      setFieldErrors({})
                    }}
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
                    name="bulk-outcome"
                    value="waitlisted"
                    checked={outcome === 'waitlisted'}
                    onChange={() => {
                      setOutcome('waitlisted')
                      setTargetStageId('')
                      setFieldErrors({})
                    }}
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
                    name="bulk-outcome"
                    value="rejected"
                    checked={outcome === 'rejected'}
                    onChange={() => {
                      setOutcome('rejected')
                      setTargetStageId('')
                      setFieldErrors({})
                    }}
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

            {/* Target Stage selector */}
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

            {/* Reason */}
            <div className="flex flex-col gap-1.5">
              <McTextarea
                id="bulk-decision-reason"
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
                    ? 'Provide a reason for the rejections...'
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
                    disabled={decideBulkMutation.isPending}
                  >
                    Cancel
                  </McButton>
                }
              />
              <McButton
                type="submit"
                isLoading={decideBulkMutation.isPending}
                className="min-h-11"
                destructive={outcome === 'rejected'}
              >
                Apply to {selectedPeople.length} people
              </McButton>
            </McDialogFooter>
          </form>
        )}
      </McDialogContent>
    </McDialog>
  )
}
