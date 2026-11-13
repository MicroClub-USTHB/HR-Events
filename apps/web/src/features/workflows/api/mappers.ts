import { z } from 'zod'
import {
  EnumEventStatusCodeError,
  EnumWorkflowStatusCodeError,
} from '@hr-event/contracts'
import type {
  StageTransitionDto,
  WorkflowDto,
  WorkflowStageDto,
} from '@hr-event/contracts'
import { ApiError } from '@/shared/types'
import type {
  StageTransition,
  Workflow,
  WorkflowError,
  WorkflowStage,
} from '../types'

// Field by field, so a new wire field never reaches the UI type unnoticed.
export function toWorkflowStage(dto: WorkflowStageDto): WorkflowStage {
  return {
    id: dto.id,
    workflowId: dto.workflowId,
    name: dto.name,
    kind: dto.kind,
    position: dto.position,
  }
}

export function toWorkflow(dto: WorkflowDto): Workflow {
  return {
    id: dto.id,
    eventId: dto.eventId,
    name: dto.name,
    personTypeId: dto.personTypeId,
    isDefault: dto.isDefault,
    // The API reads stages by position already; sorting here keeps the order whatever the source.
    stages: dto.stages
      .map(toWorkflowStage)
      .sort((a, b) => a.position - b.position),
  }
}

export function toStageTransition(dto: StageTransitionDto): StageTransition {
  return {
    id: dto.id,
    eventPersonId: dto.eventPersonId,
    fromStageId: dto.fromStageId,
    toStageId: dto.toStageId,
    actor: dto.actor,
    reason: dto.reason,
    at: new Date(dto.createdAt),
  }
}

// The API's error body: a 5-digit statusCode, and per-field errors when the input is invalid.
const errorBodySchema = z.object({
  statusCode: z.number().optional(),
  errors: z
    .array(z.object({ path: z.string(), message: z.string() }))
    .optional(),
})

interface WorkflowErrorText {
  message: string
  field?: string
}

// Matched by statusCode, not HTTP status: most invariants share 409. `field` puts the message under that form field.
const WORKFLOW_ERRORS: Partial<Record<number, WorkflowErrorText>> = {
  [EnumWorkflowStatusCodeError.notFound]: {
    message: 'This workflow no longer exists.',
  },
  [EnumWorkflowStatusCodeError.stageNotFound]: {
    message: 'This stage no longer exists.',
  },
  [EnumWorkflowStatusCodeError.missingIntake]: {
    message:
      'Every workflow needs exactly one intake stage: it cannot be deleted or given another kind.',
  },
  [EnumWorkflowStatusCodeError.multipleIntakeStages]: {
    message: 'This workflow already has its intake stage. Pick another kind.',
    field: 'kind',
  },
  [EnumWorkflowStatusCodeError.reviewRequired]: {
    message:
      'A review stage is required for staff and participants: keep at least one.',
  },
  [EnumWorkflowStatusCodeError.stageHoldsEventPersons]: {
    message:
      'People are still in this stage. Move them to another stage first.',
  },
  [EnumWorkflowStatusCodeError.workflowHoldsEventPersons]: {
    message: 'People already follow this workflow, so it cannot be deleted.',
  },
  [EnumWorkflowStatusCodeError.typeLocked]: {
    message:
      'People already follow this workflow, so its person type cannot change.',
  },
  [EnumWorkflowStatusCodeError.typeArchived]: {
    message: 'This person type is archived. Choose another one.',
    field: 'personTypeId',
  },
  [EnumWorkflowStatusCodeError.nameTaken]: {
    message: 'A workflow with this name already exists here.',
    field: 'name',
  },
  [EnumWorkflowStatusCodeError.defaultAlreadyExists]: {
    message: 'This person type already has a default workflow.',
    field: 'personTypeId',
  },
  [EnumWorkflowStatusCodeError.stageReorderInvalid]: {
    message: 'The stages changed meanwhile. They are refreshed; try again.',
  },
  [EnumWorkflowStatusCodeError.sourceInvalid]: {
    message:
      'The workflow to start from is not the default of this person type.',
  },
  [EnumEventStatusCodeError.notFound]: {
    message: 'This event no longer exists.',
  },
  [EnumEventStatusCodeError.archived]: {
    message: 'This event is archived: its workflows can no longer change.',
  },
}

const FALLBACK = 'Something went wrong. Try again.'

export function toWorkflowError(error: unknown): WorkflowError {
  if (!(error instanceof ApiError)) {
    return { message: FALLBACK, fields: {} }
  }
  if (error.status === 0) {
    return {
      message:
        'The server cannot be reached. Check your connection, then retry.',
      fields: {},
    }
  }
  if (error.status === 403) {
    return { message: 'You do not have permission to do this.', fields: {} }
  }

  const body = errorBodySchema.safeParse(error.body)
  const statusCode = body.success ? body.data.statusCode : undefined
  const known =
    statusCode === undefined ? undefined : WORKFLOW_ERRORS[statusCode]
  if (known) {
    return {
      message: known.message,
      fields: known.field ? { [known.field]: known.message } : {},
    }
  }

  const fieldErrors = body.success ? (body.data.errors ?? []) : []
  if (
    (error.status === 400 || error.status === 422) &&
    fieldErrors.length > 0
  ) {
    const fields: Partial<Record<string, string>> = {}
    // The first message per field is the one shown.
    for (const { path, message } of fieldErrors) {
      fields[path] ??= message
    }
    return { message: 'Check the highlighted fields.', fields }
  }

  if (error.status === 404) {
    return { message: 'It no longer exists. Refresh the page.', fields: {} }
  }

  return { message: FALLBACK, fields: {} }
}
