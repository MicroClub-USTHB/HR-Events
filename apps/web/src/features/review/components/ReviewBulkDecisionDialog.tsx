import { useState } from 'react'
import type { FormEvent } from 'react'
import { AlertCircle, CheckCircle2 } from 'lucide-react'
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
import { toBulkSummary, toReviewError } from '../api/mappers'
import { useDecideBulkMutation } from '../api/mutations'
import { DecisionFields, validateDecision } from './DecisionFields'
import type { DecisionErrors } from './DecisionFields'
import type {
  BulkDecisionSummary,
  ReviewQueueItem,
  ReviewWorkflowOption,
} from '../types'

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
  const [fieldErrors, setFieldErrors] = useState<DecisionErrors>({})
  const [generalError, setGeneralError] = useState<string>()
  const [summary, setSummary] = useState<BulkDecisionSummary | null>(null)

  const decideBulkMutation = useDecideBulkMutation(eventId)

  // Matching candidate stages
  const matchingStages = (workflow?.stages ?? []).filter(
    (s) => s.kind === outcome,
  )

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
      setFieldErrors(fields)
    }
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
              <McButton
                onClick={() => handleOpenChange(false)}
                className="min-h-11"
              >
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

            <DecisionFields
              outcome={outcome}
              onOutcomeChange={(next) => {
                setOutcome(next)
                setTargetStageId('')
                setFieldErrors({})
              }}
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
