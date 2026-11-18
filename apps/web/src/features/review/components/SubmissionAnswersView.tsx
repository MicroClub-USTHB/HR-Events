import { useSubmissionAnswers } from '../api/queries'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import { McAlert } from '@/shared/components/ui/mc-alert'

interface SubmissionAnswersViewProps {
  submissionId: string
}

export function SubmissionAnswersView({
  submissionId,
}: SubmissionAnswersViewProps) {
  const query = useSubmissionAnswers(submissionId)

  if (query.isLoading) {
    return (
      <div className="flex flex-col gap-2 py-2">
        <McSkeleton rectangle height={20} className="w-1/2" />
        <McSkeleton rectangle height={40} className="w-full" />
        <McSkeleton rectangle height={20} className="w-1/3" />
        <McSkeleton rectangle height={40} className="w-full" />
      </div>
    )
  }

  if (query.isError) {
    return (
      <McAlert
        variant="destructive"
        title="Could not load submission answers"
        description="The submission responses could not be loaded. Try again later."
      />
    )
  }

  const answers = query.data?.answers ?? []

  if (answers.length === 0) {
    return (
      <p className="paragraph-sm py-2 text-muted-foreground">
        No submission answers available.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-3 rounded-md border border-border bg-muted/30 p-3">
      <h4 className="paragraph-xs font-semibold tracking-wider text-muted-foreground uppercase">
        Application answers
      </h4>
      <dl className="grid gap-2.5">
        {answers.map((answer) => (
          <div key={answer.id} className="flex flex-col gap-0.5">
            <dt className="paragraph-xs font-medium text-foreground">
              {answer.label}
            </dt>
            <dd className="paragraph-sm break-words text-muted-foreground">
              {formatAnswerValue(answer.value)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function formatAnswerValue(value: unknown): string {
  if (value === null || value === undefined) {
    return '—'
  }
  if (Array.isArray(value)) {
    return value.join(', ')
  }
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No'
  }
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value)
  }
  return JSON.stringify(value)
}
