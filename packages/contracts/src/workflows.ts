/**
 * Closed list of stage kinds in phase 1 (spec "Data model", S11).
 * @public
 */
export type WorkflowStageKind =
  | "intake"
  | "review"
  | "accepted"
  | "waitlisted"
  | "rejected"
  | "checkpoint"
  | "attended";

/**
 * Wire shape of a WorkflowStage (spec "Data model"): camelCase, ISO-8601 strings.
 * @public
 */
export interface WorkflowStageDto {
  id: string;
  workflowId: string;
  name: string;
  kind: WorkflowStageKind;
  position: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Wire shape of a Workflow with its stages (spec "Data model"): camelCase, ISO-8601 strings.
 * @public
 */
export interface WorkflowDto {
  id: string;
  eventId: string | null;
  name: string;
  personTypeId: string;
  isDefault: boolean;
  stages: WorkflowStageDto[];
  createdAt: string;
  updatedAt: string;
}

/**
 * Wire shape of a StageTransition (append-only history): camelCase, ISO-8601 strings.
 * @public
 */
export interface StageTransitionDto {
  id: string;
  eventPersonId: string;
  fromStageId: string | null;
  toStageId: string;
  actor: string;
  reason: string | null;
  createdAt: string;
}

/**
 * Request body for creating a workflow.
 * @public
 */
export interface CreateWorkflowDto {
  eventId?: string | null;
  name: string;
  personTypeId: string;
  fromWorkflowId?: string | null;
  isDefault?: boolean;
}

/**
 * Request body for updating a workflow.
 * @public
 */
export interface UpdateWorkflowDto {
  name?: string;
  personTypeId?: string;
  isDefault?: boolean;
}

/**
 * Request body for creating a workflow stage.
 * @public
 */
export interface CreateWorkflowStageDto {
  workflowId: string;
  name: string;
  kind: WorkflowStageKind;
}

/**
 * Request body for updating a workflow stage.
 * @public
 */
export interface UpdateWorkflowStageDto {
  name?: string;
  kind?: WorkflowStageKind;
}

/**
 * Request body for reordering workflow stages.
 * @public
 */
export interface ReorderWorkflowStagesDto {
  stageIds: string[];
}

/**
 * `statusCode` in the error body of the workflow module (51300 block).
 * Raised by the API's workflow exceptions and read by the web to word the refusal, so both use this one list.
 * @public
 */
export enum EnumWorkflowStatusCodeError {
  notFound = 51300,
  stageNotFound = 51301,
  missingIntake = 51302,
  multipleIntakeStages = 51303,
  reviewRequired = 51304,
  stageHoldsEventPersons = 51305,
  workflowHoldsEventPersons = 51306,
  typeLocked = 51307,
  typeArchived = 51308,
  nameTaken = 51309,
  defaultAlreadyExists = 51310,
  stageReorderInvalid = 51311,
  decisionRequired = 51312,
  invalidTransition = 51313,
  sourceInvalid = 51314,
}

/**
 * Request body for copying the club default workflows into an event.
 * @public
 */
export interface SeedWorkflowDefaultsDto {
  eventId: string;
}
