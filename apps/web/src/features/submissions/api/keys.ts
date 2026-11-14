export const submissionKeys = {
  all: ['submissions'] as const,
  statuses: () => [...submissionKeys.all, 'status'] as const,
  status: (formId: string) => [...submissionKeys.statuses(), formId] as const,
}
