import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { McInput } from '@/shared/components/ui/mc-input'
import { toWorkflowError } from '../api/mappers'
import { useCreateStage } from '../api/mutations'
import { STAGE_NAME_MAX, stageNameSchema } from '../lib/names'
import { isKindUnavailable } from '../lib/stage-rules'
import type { StageKind, Workflow } from '../types'
import { KindSelect } from './KindSelect'

interface AddStageFormProps {
  workflow: Workflow
  /** Called with the success message after a save, or with nothing on cancel. */
  onDone: (message?: string) => void
}

// A new stage goes at the end of the workflow; the move buttons place it.
export function AddStageForm({ workflow, onDone }: AddStageFormProps) {
  const createStage = useCreateStage()
  const [name, setName] = useState('')
  // A workflow always has its intake stage, so a new one starts as a checkpoint.
  const [kind, setKind] = useState<StageKind>('checkpoint')
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({})
  const [formError, setFormError] = useState<string>()
  const focusOnMount = useCallback((node: HTMLInputElement | null) => {
    node?.focus()
  }, [])

  function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    setFormError(undefined)
    const parsed = stageNameSchema.safeParse(name)
    if (!parsed.success) {
      setErrors({ name: parsed.error.issues[0]?.message })
      return
    }
    setErrors({})
    createStage.mutate(
      { workflowId: workflow.id, name: parsed.data, kind },
      {
        onSuccess: (stage) => onDone(`“${stage.name}” is added.`),
        onError: (error) => {
          const { message, fields } = toWorkflowError(error)
          setErrors(fields)
          if (!fields.name && !fields.kind) {
            setFormError(message)
          }
        },
      },
    )
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      aria-label={`New stage in ${workflow.name}`}
      className="flex flex-col gap-3 rounded-lg border border-dashed border-border p-3"
    >
      {formError && (
        <McAlert
          variant="destructive"
          title="The stage was not added"
          description={formError}
        />
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <McInput
          ref={focusOnMount}
          name="name"
          label="Stage name"
          required
          autoComplete="off"
          maxLength={STAGE_NAME_MAX}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              onDone()
            }
          }}
          error={errors.name}
        />
        <KindSelect
          value={kind}
          onChange={setKind}
          isUnavailable={(next) => isKindUnavailable(next, workflow)}
          error={errors.kind}
        />
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <McButton
          type="button"
          variant="secondary"
          onClick={() => onDone()}
          className="min-h-11"
        >
          Cancel
        </McButton>
        <McButton
          type="submit"
          disabled={createStage.isPending}
          className="min-h-11"
        >
          {createStage.isPending ? 'Adding…' : 'Add stage'}
        </McButton>
      </div>
    </form>
  )
}
