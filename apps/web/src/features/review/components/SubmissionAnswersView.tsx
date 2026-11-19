import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import { useSubmissionAnswers } from '../api/queries'

interface SubmissionAnswersViewProps {
  submissionId: string
}

export function SubmissionAnswersView({
  submissionId,
}: SubmissionAnswersViewProps) {
  const query = useSubmissionAnswers(submissionId)

  if (query.isPending) {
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
      <div className="flex flex-col items-start gap-3">
        <McAlert
          variant="destructive"
          title="Could not load submission answers"
          description="The submission responses could not be loaded."
        />
        <McButton
          type="button"
          variant="secondary"
          onClick={() => void query.refetch()}
          className="min-h-11"
        >
          Retry
        </McButton>
      </div>
    )
  }

  if (query.data.length === 0) {
    return (
      <p className="paragraph-sm py-2 text-muted-foreground">
        No submission answers available.
      </p>
    )
  }

  return (
    <dl className="grid gap-2.5 rounded-md border border-border bg-muted/30 p-3">
      {query.data.map((answer) => (
        <div key={answer.id} className="flex flex-col gap-0.5">
          <dt className="paragraph-xs font-medium text-foreground">
            {answer.label}
          </dt>
          <dd className="paragraph-sm break-words text-muted-foreground">
            {answer.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}
