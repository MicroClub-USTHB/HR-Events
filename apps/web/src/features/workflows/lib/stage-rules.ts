import type {
  StageKind,
  Workflow,
  WorkflowPersonType,
  WorkflowStage,
} from '../types'

// The workflow invariants (scope S11) the UI can see coming, so a control that would be refused is disabled
// with the reason instead. The API still checks every one of them; these only spare a refused request.

/** The last review stage of a staff or participant workflow (rule 3 of the person-type rules). */
function isRequiredReview(
  stage: WorkflowStage,
  workflow: Workflow,
  personType: WorkflowPersonType | undefined,
): boolean {
  return (
    stage.kind === 'review' &&
    personType?.builtin === true &&
    workflow.stages.filter((s) => s.kind === 'review').length <= 1
  )
}

const requiredReviewReason = (personType: WorkflowPersonType | undefined) =>
  `A review stage is required for ${personType?.name ?? 'this person type'}.`

/** Why the stage cannot be deleted, or undefined when it can. `occupancy`: people in it, when known. */
export function deleteBlockReason(
  stage: WorkflowStage,
  workflow: Workflow,
  personType: WorkflowPersonType | undefined,
  occupancy: number | undefined,
): string | undefined {
  if (occupancy !== undefined && occupancy > 0) {
    return occupancy === 1
      ? '1 person is in this stage. Move them to another stage first.'
      : `${occupancy} people are in this stage. Move them to another stage first.`
  }
  if (stage.kind === 'intake') {
    return 'Every workflow needs its intake stage.'
  }
  if (isRequiredReview(stage, workflow, personType)) {
    return requiredReviewReason(personType)
  }
  return undefined
}

/** Why the stage's kind cannot change, or undefined when it can. */
export function kindChangeBlockReason(
  stage: WorkflowStage,
  workflow: Workflow,
  personType: WorkflowPersonType | undefined,
): string | undefined {
  if (stage.kind === 'intake') {
    return 'The intake stage keeps its kind: every workflow needs one.'
  }
  if (isRequiredReview(stage, workflow, personType)) {
    return requiredReviewReason(personType)
  }
  return undefined
}

/** A kind that would break "exactly one intake stage" if picked (for a new stage, or another stage). */
export function isKindUnavailable(
  kind: StageKind,
  workflow: Workflow,
  stageId?: string,
): boolean {
  return (
    kind === 'intake' &&
    workflow.stages.some((s) => s.kind === 'intake' && s.id !== stageId)
  )
}

/** The stage ids after dropping one stage where another stood; undefined when nothing moves. */
export function reorderStageIds(
  stages: WorkflowStage[],
  movedId: string,
  targetId: string,
): string[] | undefined {
  const ids = stages.map((s) => s.id)
  const from = ids.indexOf(movedId)
  const to = ids.indexOf(targetId)
  if (from === -1 || to === -1 || from === to) {
    return undefined
  }
  ids.splice(from, 1)
  ids.splice(to, 0, movedId)
  return ids
}
