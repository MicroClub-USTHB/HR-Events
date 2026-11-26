import { http, HttpResponse } from 'msw'
import type {
  StageTransitionDto,
  WorkflowDto,
  WorkflowStageDto,
} from '@hr-event/contracts'
import type { WorkflowPersonType } from '@/features/workflows'
import { apiUrl, corsHeaders, eventDto } from '../../mocks/handlers'
import { server } from '../../mocks/server'

// Workflow fixtures typed with the contract, so a contract change breaks the tests at compile time.

export const participantType: WorkflowPersonType = {
  id: '5a1c7e2b-9d34-4f6a-8b1e-2c3d4e5f6a71',
  name: 'participant',
  builtin: true,
  archived: false,
}
export const guestType: WorkflowPersonType = {
  id: '6b2d8f3c-0e45-4a7b-9c2f-3d4e5f6a7b82',
  name: 'guest',
  builtin: false,
  archived: false,
}
export const juryType: WorkflowPersonType = {
  id: '7c3e9a4d-1f56-4b8c-8d3a-4e5f6a7b8c93',
  name: 'jury',
  builtin: false,
  archived: false,
}
export const personTypes = [participantType, guestType, juryType]

const workflowId = 'e4b80c1a-2b3c-4d5e-8f6a-7b8c9d0e1f20'
const stage = (
  id: string,
  name: string,
  kind: WorkflowStageDto['kind'],
  position: number,
): WorkflowStageDto => ({
  id,
  workflowId,
  name,
  kind,
  position,
  createdAt: '2026-11-01T09:00:00.000Z',
  updatedAt: '2026-11-01T09:00:00.000Z',
})

export const intakeStage = stage(
  'a1000000-0000-4000-8000-000000000001',
  'Registered',
  'intake',
  1,
)
export const reviewStage = stage(
  'a1000000-0000-4000-8000-000000000002',
  'Screening',
  'review',
  2,
)
export const acceptedStage = stage(
  'a1000000-0000-4000-8000-000000000003',
  'Accepted',
  'accepted',
  3,
)
export const attendedStage = stage(
  'a1000000-0000-4000-8000-000000000004',
  'Attended',
  'attended',
  4,
)

export const workflowDto: WorkflowDto = {
  id: workflowId,
  eventId: eventDto.id,
  name: 'Participants',
  personTypeId: participantType.id,
  isDefault: false,
  // Out of order on purpose: the mapper sorts by position.
  stages: [acceptedStage, intakeStage, attendedStage, reviewStage],
  createdAt: '2026-11-01T09:00:00.000Z',
  updatedAt: '2026-11-01T09:00:00.000Z',
}

export const defaultWorkflowDto: WorkflowDto = {
  id: 'd1000000-0000-4000-8000-000000000001',
  eventId: null,
  name: 'Guests (default)',
  personTypeId: guestType.id,
  isDefault: true,
  stages: [
    {
      ...intakeStage,
      id: 'd2000000-0000-4000-8000-000000000001',
      workflowId: 'd1000000-0000-4000-8000-000000000001',
      name: 'Invited',
    },
    {
      ...acceptedStage,
      id: 'd2000000-0000-4000-8000-000000000002',
      workflowId: 'd1000000-0000-4000-8000-000000000001',
      name: 'Confirmed',
      position: 2,
    },
  ],
  createdAt: '2026-11-01T09:00:00.000Z',
  updatedAt: '2026-11-01T09:00:00.000Z',
}

export const transitionDtos: StageTransitionDto[] = [
  {
    id: 'f1000000-0000-4000-8000-000000000001',
    eventPersonId: 'c1000000-0000-4000-8000-000000000001',
    fromStageId: null,
    toStageId: intakeStage.id,
    actor: 'system',
    reason: null,
    createdAt: '2026-11-02T10:00:00.000Z',
  },
  {
    id: 'f1000000-0000-4000-8000-000000000002',
    eventPersonId: 'c1000000-0000-4000-8000-000000000001',
    fromStageId: intakeStage.id,
    toStageId: reviewStage.id,
    actor: '123456789012345678',
    reason: 'Complete application',
    createdAt: '2026-11-03T10:00:00.000Z',
  },
]

/** Answers the workflow list: the event's workflows when eventId is sent, the defaults otherwise. */
export function answerWorkflows({
  event = [workflowDto],
  defaults = [defaultWorkflowDto],
}: { event?: WorkflowDto[]; defaults?: WorkflowDto[] } = {}) {
  server.use(
    http.get(`${apiUrl}/v1/staff/workflow/list`, ({ request }) =>
      HttpResponse.json(
        {
          data: new URL(request.url).searchParams.has('eventId')
            ? event
            : defaults,
        },
        { headers: corsHeaders },
      ),
    ),
  )
}

/** Answers the per-stage people count; `counts` by stage id, 0 for any other. */
export function answerOccupancy(counts: Record<string, number> = {}) {
  server.use(
    http.get(`${apiUrl}/v1/staff/person/list`, ({ request }) => {
      const stageId = new URL(request.url).searchParams.get('stageId') ?? ''
      return HttpResponse.json(
        { data: [], total: counts[stageId] ?? 0, page: 1, pageSize: 1 },
        { headers: corsHeaders },
      )
    }),
  )
}
