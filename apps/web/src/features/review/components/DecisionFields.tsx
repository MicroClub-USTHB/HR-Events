import { useId } from 'react'
import type { DecisionOutcome } from '@hr-event/contracts'
import {
  McRadioGroup,
  McRadioGroupItem,
} from '@/shared/components/ui/mc-radio-group'
import {
  McSelect,
  McSelectContent,
  McSelectItem,
  McSelectTrigger,
  McSelectValue,
} from '@/shared/components/ui/mc-select'
import { McTextarea } from '@/shared/components/ui/mc-textarea'
import type { ReviewStageOption } from '../types'

// The API's ReviewReasonMaxLength.
export const MAX_REASON_LENGTH = 1000

const OUTCOMES: { value: DecisionOutcome; text: string; support: string }[] = [
  { value: 'accepted', text: 'Accept', support: 'Issues the QR code' },
  { value: 'waitlisted', text: 'Waitlist', support: 'Reserve pool' },
  { value: 'rejected', text: 'Reject', support: 'Reason required' },
]

export interface DecisionErrors {
  reason?: string
  targetStageId?: string
}

interface DecisionFieldsProps {
  outcome: DecisionOutcome
  onOutcomeChange: (outcome: DecisionOutcome) => void
  // The workflow's stages of the chosen outcome's kind: a picker shows when there are several.
  targetStages: ReviewStageOption[]
  targetStageId: string
  onTargetStageChange: (id: string) => void
  reason: string
  onReasonChange: (reason: string) => void
  errors: DecisionErrors
}

// Outcome, target stage and reason: the same fields for one decision and for a bulk one.
export function DecisionFields({
  outcome,
  onOutcomeChange,
  targetStages,
  targetStageId,
  onTargetStageChange,
  reason,
  onReasonChange,
  errors,
}: DecisionFieldsProps) {
  const outcomeLabelId = useId()
  const stageLabelId = useId()
  const stageErrorId = useId()
  const reasonId = useId()
  const rejected = outcome === 'rejected'

  return (
    <>
      <div className="flex flex-col gap-2">
        <span
          id={outcomeLabelId}
          className="paragraph-sm font-medium text-foreground"
        >
          Decision outcome <span className="text-destructive">*</span>
        </span>
        <McRadioGroup
          aria-labelledby={outcomeLabelId}
          value={outcome}
          onValueChange={(value) => onOutcomeChange(value as DecisionOutcome)}
          className="grid-cols-1 sm:grid-cols-3"
        >
          {OUTCOMES.map((option) => (
            <McRadioGroupItem
              key={option.value}
              value={option.value}
              text={option.text}
              supportText={option.support}
              className="min-h-11 rounded-md border border-border p-3 has-[[data-checked]]:border-primary has-[[data-checked]]:bg-primary/5"
            />
          ))}
        </McRadioGroup>
      </div>

      {targetStages.length > 1 && (
        <div className="flex flex-col gap-1.5">
          <span
            id={stageLabelId}
            className="paragraph-sm font-medium text-foreground"
          >
            Target stage <span className="text-destructive">*</span>
          </span>
          <McSelect
            items={targetStages.map((s) => ({ value: s.id, label: s.name }))}
            value={targetStageId}
            onValueChange={(value) => onTargetStageChange(value ?? '')}
          >
            <McSelectTrigger
              aria-labelledby={stageLabelId}
              aria-invalid={errors.targetStageId ? true : undefined}
              aria-describedby={errors.targetStageId ? stageErrorId : undefined}
              className="min-h-11 w-full"
            >
              <McSelectValue placeholder="Select target stage" />
            </McSelectTrigger>
            <McSelectContent>
              {targetStages.map((s) => (
                <McSelectItem key={s.id} value={s.id}>
                  {s.name}
                </McSelectItem>
              ))}
            </McSelectContent>
          </McSelect>
          {errors.targetStageId && (
            <p id={stageErrorId} className="paragraph-xs text-destructive">
              {errors.targetStageId}
            </p>
          )}
        </div>
      )}

      <McTextarea
        id={reasonId}
        label={
          <span>
            Reason{' '}
            {rejected ? (
              <span className="text-destructive">* (required)</span>
            ) : (
              <span className="text-muted-foreground">(optional)</span>
            )}
          </span>
        }
        placeholder={
          rejected
            ? 'Provide a reason for the rejection...'
            : 'Add an optional note explaining the decision...'
        }
        value={reason}
        onChange={(e) => onReasonChange(e.target.value)}
        error={errors.reason}
        maxLength={MAX_REASON_LENGTH}
        rows={3}
        addonBottom={
          <span className="paragraph-xs text-muted-foreground">
            {reason.length}/{MAX_REASON_LENGTH}
          </span>
        }
      />
    </>
  )
}

// Client-side checks shared by both dialogs; the API checks the same rules again.
export function validateDecision(
  outcome: DecisionOutcome,
  reason: string,
  targetStages: ReviewStageOption[],
  targetStageId: string,
): DecisionErrors {
  const errors: DecisionErrors = {}
  if (outcome === 'rejected' && !reason.trim()) {
    errors.reason = 'A reason is required when rejecting a person.'
  }
  if (targetStages.length > 1 && !targetStageId) {
    errors.targetStageId = 'Please select a target stage for this outcome.'
  }
  return errors
}
