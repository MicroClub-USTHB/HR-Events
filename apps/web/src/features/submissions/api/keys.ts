import type { SubmissionListParams } from '../types'

export const submissionKeys = {
  all: ['submissions'] as const,
  statuses: () => [...submissionKeys.all, 'status'] as const,
  status: (formId: string) => [...submissionKeys.statuses(), formId] as const,
  lists: () => [...submissionKeys.all, 'list'] as const,
  list: (params: SubmissionListParams) =>
    [...submissionKeys.lists(), params] as const,
  details: () => [...submissionKeys.all, 'detail'] as const,
  detail: (id: string) => [...submissionKeys.details(), id] as const,
}
