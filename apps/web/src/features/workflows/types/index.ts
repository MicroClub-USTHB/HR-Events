import type { WorkflowStageKind } from '@hr-event/contracts'

// UI shapes of the workflows (scope S11). The wire shapes (WorkflowDto, ...) live in @hr-event/contracts.

/** The closed list of stage kinds, in the order a person usually moves through them. */
export const STAGE_KINDS = [
  'intake',
  'review',
  'accepted',
  'waitlisted',
  'rejected',
  'checkpoint',
  'attended',
] as const satisfies readonly WorkflowStageKind[]
export type StageKind = (typeof STAGE_KINDS)[number]

export interface WorkflowStage {
  id: string
  workflowId: string
  name: string
  kind: StageKind
  /** 1-based; the stages of a workflow are kept sorted by it. */
  position: number
}

export interface Workflow {
  id: string
  /** null for a default workflow (Settings). */
  eventId: string | null
  name: string
  personTypeId: string
  /** The default workflow of its person type, that a new event workflow can start from. */
  isDefault: boolean
  /** Sorted by position. */
  stages: WorkflowStage[]
}

/** One move of an event person between stages (append-only history). */
export interface StageTransition {
  id: string
  eventPersonId: string
  /** null for the first entry, when the person entered the workflow. */
  fromStageId: string | null
  toStageId: string
  /** Who made the move (a Discord ID, or the system). */
  actor: string
  reason: string | null
  at: Date
}

/** A person type as the workflow screens need it; the route hands the list in (route-level composition). */
export interface WorkflowPersonType {
  id: string
  name: string
  /** staff and participant: their workflows need a review stage. */
  builtin: boolean
  /** Still named on its workflows, but never offered for a new one. */
  archived: boolean
}

export interface CreateWorkflowInput {
  /** null for a default workflow. */
  eventId: string | null
  name: string
  personTypeId: string
  /** The default workflow of the same type whose stages are copied. */
  fromWorkflowId?: string
}

// A failed call put into words: `message` for an alert, `fields` for messages under form fields (by field name).
export interface WorkflowError {
  message: string
  fields: Partial<Record<string, string>>
}
