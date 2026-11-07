import { useRef, useState } from 'react'
import type { ComponentProps, FormEvent } from 'react'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import {
  McDialog,
  McDialogClose,
  McDialogContent,
  McDialogDescription,
  McDialogFooter,
  McDialogHeader,
  McDialogTitle,
} from '@/shared/components/ui/mc-dialog'
import { McInput } from '@/shared/components/ui/mc-input'
import { toPersonTypeError } from '../api/mappers'
import { useCreatePersonType } from '../api/mutations'
import { PERSON_TYPE_NAME_MAX, personTypeNameSchema } from '../lib/name'
import type { PersonType } from '../types'

interface PersonTypeFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Called with the new type once the API accepted it; the dialog then closes. */
  onSaved?: (type: PersonType) => void
  /** Where focus goes on close (Base UI `finalFocus`); by default back to the button that opened the dialog. */
  finalFocus?: ComponentProps<typeof McDialogContent>['finalFocus']
}

// Adds a person type. Renaming happens in the row itself (PersonTypeRow).
export function PersonTypeFormDialog({
  open,
  onOpenChange,
  onSaved,
  finalFocus,
}: PersonTypeFormDialogProps) {
  return (
    <McDialog open={open} onOpenChange={onOpenChange}>
      <McDialogContent
        finalFocus={finalFocus}
        className="max-h-[calc(100dvh-2rem)] w-[min(32rem,calc(100%-2rem))] overflow-y-auto"
      >
        {/* Mounted only while open, so every opening starts empty. */}
        <PersonTypeForm
          onSaved={(saved) => {
            onOpenChange(false)
            onSaved?.(saved)
          }}
        />
      </McDialogContent>
    </McDialog>
  )
}

function PersonTypeForm({ onSaved }: { onSaved: (type: PersonType) => void }) {
  const [name, setName] = useState('')
  const [error, setError] = useState<string>()
  const [formError, setFormError] = useState<string>()
  const createPersonType = useCreatePersonType()
  // The submit button is disabled while the request runs, which drops focus to the page: a failure puts it back here.
  const inputRef = useRef<HTMLInputElement>(null)

  async function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    setFormError(undefined)

    const parsed = personTypeNameSchema.safeParse(name)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message)
      return
    }
    setError(undefined)

    try {
      onSaved(await createPersonType.mutateAsync(parsed.data))
    } catch (failure) {
      const { message, fields } = toPersonTypeError(failure)
      // A message about the name shows under the field only, so it is not announced twice.
      setFormError(fields.name ? undefined : message)
      setError(fields.name)
      inputRef.current?.focus()
    }
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <McDialogHeader>
        <McDialogTitle>New person type</McDialogTitle>
        <McDialogDescription>
          A kind of person an event can involve, such as a speaker or a
          volunteer. Workflows are then built for it.
        </McDialogDescription>
      </McDialogHeader>

      {formError && (
        <McAlert
          variant="destructive"
          title="The person type was not added"
          description={formError}
        />
      )}

      <McInput
        ref={inputRef}
        name="name"
        label="Name"
        required
        autoComplete="off"
        placeholder="Speaker"
        maxLength={PERSON_TYPE_NAME_MAX}
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={error}
      />

      <McDialogFooter className="pb-0">
        <McDialogClose
          render={
            <McButton type="button" variant="secondary" className="min-h-11">
              Cancel
            </McButton>
          }
        />
        <McButton
          type="submit"
          disabled={createPersonType.isPending}
          className="min-h-11"
        >
          {createPersonType.isPending ? 'Adding…' : 'Add type'}
        </McButton>
      </McDialogFooter>
    </form>
  )
}
