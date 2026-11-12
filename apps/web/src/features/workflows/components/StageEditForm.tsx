import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { McInput } from '@/shared/components/ui/mc-input'
import { toWorkflowError } from '../api/mappers'
import { useUpdateStage } from '../api/mutations'
import { STAGE_NAME_MAX, stageNameSchema } from '../lib/names'
import { STAGE_KIND_TEXT } from '../lib/stage-kinds'
import { isKindUnavailable, kindChangeBlockReason } from '../lib/stage-rules'
import type {
  StageKind,
  Workflow,
  WorkflowPersonType,
  WorkflowStage,
} from '../types'
import { KindSelect } from './KindSelect'

interface StageEditFormProps {
  stage: WorkflowStage
  workflow: Workflow
  personType: WorkflowPersonType | undefined
  /** Called with the success message, or with nothing on cancel or when nothing changed. */
  onDone: (message?: string) => void
}

// Rename a stage and change its kind, in place of its row.
export function StageEditForm({
  stage,
  workflow,
  personType,
  onDone,
}: StageEditFormProps) {
  const updateStage = useUpdateStage()
  const [name, setName] = useState(stage.name)
  const [kind, setKind] = useState<StageKind>(stage.kind)
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({})
  const [formError, setFormError] = useState<string>()
  const kindLock = kindChangeBlockReason(stage, workflow, personType)
  // Opened on purpose by the Edit button, so focus goes straight to the name.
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
    const changes = {
      ...(parsed.data === stage.name ? {} : { name: parsed.data }),
      ...(kind === stage.kind ? {} : { kind }),
    }
    if (Object.keys(changes).length === 0) {
      onDone()
      return
    }
    updateStage.mutate(
      { id: stage.id, ...changes },
      {
        onSuccess: (saved) => onDone(`“${saved.name}” is saved.`),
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
      className="flex flex-col gap-3"
      aria-label={`Edit ${stage.name}`}
    >
      {formError && (
        <McAlert
          variant="destructive"
          title="The stage was not saved"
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
        {kindLock ? (
          <div className="flex flex-col gap-1.5">
            <span className="paragraph-sm font-medium text-foreground">
              Kind
            </span>
            <p className="paragraph-sm text-foreground">
              {STAGE_KIND_TEXT[stage.kind].label}
            </p>
            <p className="paragraph-xs text-muted-foreground">{kindLock}</p>
          </div>
        ) : (
          <KindSelect
            value={kind}
            onChange={setKind}
            isUnavailable={(next) =>
              isKindUnavailable(next, workflow, stage.id)
            }
            error={errors.kind}
          />
        )}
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
          disabled={updateStage.isPending}
          className="min-h-11"
        >
          {updateStage.isPending ? 'Saving…' : 'Save'}
        </McButton>
      </div>
    </form>
  )
}
