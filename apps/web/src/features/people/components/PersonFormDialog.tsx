import { useState } from 'react'
import type { FormEvent } from 'react'
import { z } from 'zod'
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
import { toPersonError } from '../api/mappers'
import { useUpdatePerson } from '../api/mutations'
import {
  personFormSchema,
  toPersonChanges,
  toPersonFormValues,
} from '../lib/person-form'
import type { PersonFormValues } from '../lib/person-form'
import type { EventPerson } from '../types'
import { PersonFormFields } from './PersonFormFields'

type FieldErrors = Partial<Record<string, string>>

interface PersonFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  person: EventPerson
  /** Called with the saved person once the API accepted it; not called when nothing changed. */
  onSaved?: (person: EventPerson) => void
}

export function PersonFormDialog({
  open,
  onOpenChange,
  person,
  onSaved,
}: PersonFormDialogProps) {
  return (
    <McDialog open={open} onOpenChange={onOpenChange}>
      <McDialogContent className="max-h-[calc(100dvh-2rem)] w-[min(32rem,calc(100%-2rem))] overflow-y-auto">
        {/* Mounted only while open, so every opening starts from the person's current values. */}
        <PersonForm
          person={person}
          onDone={(saved) => {
            onOpenChange(false)
            if (saved) {
              onSaved?.(saved)
            }
          }}
        />
      </McDialogContent>
    </McDialog>
  )
}

interface PersonFormProps {
  person: EventPerson
  /** Called with the saved person, or with nothing when the edit changed nothing (no request was sent). */
  onDone: (saved?: EventPerson) => void
}

function PersonForm({ person, onDone }: PersonFormProps) {
  const [values, setValues] = useState(() => toPersonFormValues(person))
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string>()
  const updatePerson = useUpdatePerson()

  function change(field: keyof PersonFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
  }

  async function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    setFormError(undefined)

    const result = personFormSchema.safeParse(values)
    if (!result.success) {
      const { fieldErrors } = z.flattenError(result.error)
      setErrors(
        Object.fromEntries(
          Object.entries(fieldErrors).map(([field, messages]) => [
            field,
            messages?.[0],
          ]),
        ),
      )
      return
    }
    setErrors({})

    const changes = toPersonChanges(person, result.data)
    // Nothing to send: the person already looks like this, so the dialog just closes.
    if (Object.keys(changes).length === 0) {
      onDone()
      return
    }
    try {
      onDone(await updatePerson.mutateAsync({ id: person.id, changes }))
    } catch (error) {
      const { message, fields } = toPersonError(error)
      setFormError(message)
      setErrors(fields)
    }
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <McDialogHeader>
        <McDialogTitle>Edit the person</McDialogTitle>
        <McDialogDescription>
          A person is shared by every event they join, so these details change
          everywhere.
        </McDialogDescription>
      </McDialogHeader>

      {formError && (
        <McAlert
          variant="destructive"
          title="The person was not saved"
          description={formError}
        />
      )}

      <PersonFormFields values={values} errors={errors} onChange={change} />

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
          isLoading={updatePerson.isPending}
          className="min-h-11"
        >
          Save changes
        </McButton>
      </McDialogFooter>
    </form>
  )
}
