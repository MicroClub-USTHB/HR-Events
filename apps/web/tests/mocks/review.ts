import type {
  EventPersonDto,
  ReviewDecideResponseDto,
  ReviewDecisionDto,
  SubmissionDetailDto,
} from '@hr-event/contracts'
import type { ReviewWorkflowOption } from '@/features/review'
const eventId = '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11'

export const mockPersonDto1: EventPersonDto = {
  eventPersonId: 'ep-00000000-0000-4000-8000-000000000001',
  personId: 'p-00000000-0000-4000-8000-000000000001',
  eventId,
  typeId: 'pt-00000000-0000-4000-8000-000000000001',
  workflowId: 'wf-00000000-0000-4000-8000-000000000001',
  stageId: 'st-00000000-0000-4000-8000-000000000002',
  teamId: null,
  teamTypedName: null,
  sourceSubmissionId: 'sub-00000000-0000-4000-8000-000000000001',
  name: 'Samira Belkacem',
  email: 'samira@example.com',
  discordId: '123456789012345678',
  organization: 'USTHB',
  phone: '0555000001',
  hasUnresolvedMismatch: false,
  addedBy: null,
}

export const mockPersonDto2: EventPersonDto = {
  eventPersonId: 'ep-00000000-0000-4000-8000-000000000002',
  personId: 'p-00000000-0000-4000-8000-000000000002',
  eventId,
  typeId: 'pt-00000000-0000-4000-8000-000000000001',
  workflowId: 'wf-00000000-0000-4000-8000-000000000001',
  stageId: 'st-00000000-0000-4000-8000-000000000002',
  teamId: null,
  teamTypedName: null,
  sourceSubmissionId: null,
  name: 'Karim Ziani',
  email: 'karim@example.com',
  discordId: '987654321098765432',
  organization: 'ESI',
  phone: '0555000002',
  hasUnresolvedMismatch: true,
  addedBy: null,
}

export const mockReviewDecisionDto: ReviewDecisionDto = {
  decisionId: 'dec-00000000-0000-4000-8000-000000000001',
  eventId,
  eventPersonId: mockPersonDto1.eventPersonId,
  submissionId: mockPersonDto1.sourceSubmissionId,
  outcome: 'accepted',
  reason: 'Approved for developer track',
  source: 'review',
  decidedBy: '112233445566778899',
  decidedAt: '2026-11-20T10:00:00.000Z',
}

export const mockDecideResponseDto: ReviewDecideResponseDto = {
  ...mockReviewDecisionDto,
  stageId: 'st-00000000-0000-4000-8000-000000000003',
}

export const mockSubmissionDetailDto: SubmissionDetailDto = {
  id: 'sub-00000000-0000-4000-8000-000000000001',
  formId: 'form-00000000-0000-4000-8000-000000000001',
  mcidSubmissionId: 'mcid-sub-1',
  clientRef: 'ref-1',
  receivedAt: '2026-11-19T14:30:00.000Z',
  ingestedAt: '2026-11-19T14:31:00.000Z',
  submitterEmail: 'samira@example.com',
  submitterDiscordId: '123456789012345678',
  eventPersonId: mockPersonDto1.eventPersonId,
  isCurrent: true,
  unlinkedReason: null,
  person: {
    id: mockPersonDto1.personId,
    name: mockPersonDto1.name,
    email: mockPersonDto1.email,
    discordId: mockPersonDto1.discordId,
  },
  eventPerson: {
    id: mockPersonDto1.eventPersonId,
    stageName: 'Review',
    teamName: null,
    stageId: mockPersonDto1.stageId,
    teamId: null,
  },
  answers: [
    {
      id: 'ans-1',
      fieldKey: 'experience',
      label: 'Years of Experience',
      type: 'short_text',
      value: '3 years in TypeScript & React',
    },
    {
      id: 'ans-2',
      fieldKey: 'track',
      label: 'Chosen Track',
      type: 'single_choice',
      value: 'Frontend / UI',
    },
  ],
  history: [],
  createdAt: '2026-11-19T14:30:00.000Z',
  updatedAt: '2026-11-19T14:31:00.000Z',
}

export const mockWorkflow: ReviewWorkflowOption = {
  id: 'wf-00000000-0000-4000-8000-000000000001',
  name: 'Participant Workflow',
  personTypeId: 'pt-00000000-0000-4000-8000-000000000001',
  stages: [
    {
      id: 'st-00000000-0000-4000-8000-000000000001',
      name: 'Intake',
      kind: 'intake',
      position: 1,
    },
    {
      id: 'st-00000000-0000-4000-8000-000000000002',
      name: 'Review Stage',
      kind: 'review',
      position: 2,
    },
    {
      id: 'st-00000000-0000-4000-8000-000000000003',
      name: 'Accepted',
      kind: 'accepted',
      position: 3,
    },
    {
      id: 'st-00000000-0000-4000-8000-000000000004',
      name: 'Waitlist',
      kind: 'waitlisted',
      position: 4,
    },
    {
      id: 'st-00000000-0000-4000-8000-000000000005',
      name: 'Rejected',
      kind: 'rejected',
      position: 5,
    },
  ],
}

export const mockWorkflowWithMultipleStages: ReviewWorkflowOption = {
  id: 'wf-00000000-0000-4000-8000-000000000002',
  name: 'Special Workflow',
  stages: [
    {
      id: 'st-00000000-0000-4000-8000-000000000001',
      name: 'Intake',
      kind: 'intake',
      position: 1,
    },
    {
      id: 'st-00000000-0000-4000-8000-000000000002',
      name: 'Review',
      kind: 'review',
      position: 2,
    },
    {
      id: 'st-accepted-track-a',
      name: 'Accepted - Track A',
      kind: 'accepted',
      position: 3,
    },
    {
      id: 'st-accepted-track-b',
      name: 'Accepted - Track B',
      kind: 'accepted',
      position: 4,
    },
  ],
}
