// Wire shape of a Workflow and stage: camelCase, ISO-8601 strings.
export const StageKind = {
  intake: 'intake',
  review: 'review',
  accepted: 'accepted',
  waitlisted: 'waitlisted',
  rejected: 'rejected',
  checkpoint: 'checkpoint',
  attended: 'attended',
} as const

export type StageKind = (typeof StageKind)[keyof typeof StageKind]

export interface WorkflowStageDto {
  id: string
  name: string
  kind: StageKind
  position: number
}

export interface WorkflowDto {
  id: string
  eventId: string
  name: string
  personTypeId?: string
  isDefault?: boolean
  stages?: WorkflowStageDto[]
}
