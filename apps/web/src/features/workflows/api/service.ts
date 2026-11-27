import { apiClient } from '@/shared/lib/api-client'
import type { ApiResponse, PaginatedResponse } from '@/shared/types'
import type {
  CreateWorkflowDto,
  CreateWorkflowStageDto,
  EventPersonDto,
  ReorderWorkflowStagesDto,
  SeedWorkflowDefaultsDto,
  StageTransitionDto,
  UpdateWorkflowDto,
  UpdateWorkflowStageDto,
  WorkflowDto,
  WorkflowStageDto,
} from '@hr-event/contracts'

const BASE = '/v1/staff/workflow'

export const workflowsService = {
  // Not paginated: one event's workflows, or the default workflows when no event is given.
  list: (eventId: string | null) =>
    apiClient
      .get<ApiResponse<WorkflowDto[]>>(`${BASE}/list`, {
        params: eventId ? { eventId } : {},
      })
      .then((res) => res.data.data),

  create: (input: CreateWorkflowDto) =>
    apiClient
      .post<ApiResponse<WorkflowDto>>(`${BASE}/create`, input)
      .then((res) => res.data.data),

  // Copies the default workflow of each built-in person type into the event; a type already covered is skipped.
  seedDefaults: (input: SeedWorkflowDefaultsDto) =>
    apiClient
      .post<ApiResponse<WorkflowDto[]>>(`${BASE}/seed-defaults`, input)
      .then((res) => res.data.data),

  update: (id: string, input: UpdateWorkflowDto) =>
    apiClient
      .put<ApiResponse<WorkflowDto>>(`${BASE}/update/${id}`, input)
      .then((res) => res.data.data),

  remove: (id: string) =>
    apiClient
      .delete<ApiResponse<WorkflowDto>>(`${BASE}/delete/${id}`)
      .then((res) => res.data.data),

  createStage: (input: CreateWorkflowStageDto) =>
    apiClient
      .post<ApiResponse<WorkflowStageDto>>(`${BASE}/stage/create`, input)
      .then((res) => res.data.data),

  updateStage: (stageId: string, input: UpdateWorkflowStageDto) =>
    apiClient
      .put<ApiResponse<WorkflowStageDto>>(
        `${BASE}/stage/update/${stageId}`,
        input,
      )
      .then((res) => res.data.data),

  reorderStages: (workflowId: string, input: ReorderWorkflowStagesDto) =>
    apiClient
      .put<ApiResponse<WorkflowStageDto[]>>(
        `${BASE}/stage/reorder/${workflowId}`,
        input,
      )
      .then((res) => res.data.data),

  removeStage: (stageId: string) =>
    apiClient
      .delete<ApiResponse<WorkflowStageDto>>(`${BASE}/stage/delete/${stageId}`)
      .then((res) => res.data.data),

  history: (eventPersonId: string) =>
    apiClient
      .get<ApiResponse<StageTransitionDto[]>>(
        `${BASE}/history/${eventPersonId}`,
      )
      .then((res) => res.data.data),

  // How many event persons sit at a stage: the list's total for that stage, with a one-row page.
  // The workflow DTO carries no count, and a stage holding people cannot be deleted (invariant 4).
  countStagePeople: (eventId: string, stageId: string) =>
    apiClient
      .get<PaginatedResponse<EventPersonDto>>('/v1/staff/person/list', {
        params: { eventId, stageId, page: 1, pageSize: 1 },
      })
      .then((res) => res.data.total),
}
