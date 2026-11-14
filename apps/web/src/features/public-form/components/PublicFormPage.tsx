import { useSubmitAnswers } from '../api/mutations'
import { toPublicFormFailure } from '../api/mappers'
import { usePublicForm } from '../api/queries'
import { PublicFormNotice } from './PublicFormNotice'
import { PublicFormRenderer } from './PublicFormRenderer'
import { PublicFormShell } from './PublicFormShell'
import { PublicFormSkeleton } from './PublicFormSkeleton'
import { PublicFormSuccess } from './PublicFormSuccess'

export function PublicFormPage({ slug }: { slug: string }) {
  // The mutation owns the fact that the answers are stored: there is no second copy in component state.
  const submit = useSubmitAnswers(slug)
  const isSubmitted = submit.isSuccess
  const form = usePublicForm(slug, !isSubmitted)

  if (form.isError && form.data === undefined) {
    const failure = toPublicFormFailure(form.error)
    return (
      <PublicFormShell>
        <PublicFormNotice
          kind={failure.kind}
          message={failure.message}
          onRetry={
            failure.kind === 'error' || failure.kind === 'rate-limited'
              ? () => void form.refetch()
              : undefined
          }
          isRetrying={form.isFetching}
        />
      </PublicFormShell>
    )
  }

  return (
    <PublicFormShell>
      {form.data === undefined ? (
        <PublicFormSkeleton />
      ) : isSubmitted ? (
        <PublicFormSuccess formName={form.data.name} />
      ) : (
        <PublicFormRenderer form={form.data} submit={submit} />
      )}
    </PublicFormShell>
  )
}
