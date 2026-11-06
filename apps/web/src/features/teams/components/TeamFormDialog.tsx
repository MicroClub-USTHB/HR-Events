import { useState } from 'react'
import type { ComponentProps, FormEvent } from 'react'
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
import { McInput } from '@/shared/components/ui/mc-input'
import { McTextarea } from '@/shared/components/ui/mc-textarea'
import { toTeamError } from '../api/mappers'
import { useCreateTeam, useUpdateTeam } from '../api/mutations'
import type { Team, UpdateTeamInput } from '../types'

// Same limits as the API (apps/api team.constant.ts), so most mistakes are caught before a request.
const NAME_MAX = 120
const DESCRIPTION_MAX = 500

const teamFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter a name.')
    .max(NAME_MAX, `Keep the name under ${NAME_MAX} characters.`),
  description: z
    .string()
    .trim()
    .max(
      DESCRIPTION_MAX,
      `Keep the description under ${DESCRIPTION_MAX} characters.`,
    ),
})

type TeamFormValues = z.input<typeof teamFormSchema>
type ParsedTeamForm = z.output<typeof teamFormSchema>
type FieldErrors = Partial<Record<string, string>>

// An edit sends only what changed (see UpdateTeamInput).
function toChanges(team: Team, parsed: ParsedTeamForm): UpdateTeamInput {
  const changes: UpdateTeamInput = {}
  if (parsed.name !== team.name) {
    changes.name = parsed.name
  }
  if (parsed.description !== team.description) {
    changes.description = parsed.description
  }
  return changes
}

interface TeamFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  eventId: string
  /** The team to edit; without one the dialog creates a new team. */
  team?: Team
  /** Called with the saved team once the API accepted it; the dialog then closes. Not called when an edit changed nothing. */
  onSaved?: (team: Team) => void
  /** Where focus goes on close (Base UI `finalFocus`); by default back to the button that opened the dialog. */
  finalFocus?: ComponentProps<typeof McDialogContent>['finalFocus']
}

export function TeamFormDialog({
  open,
  onOpenChange,
  eventId,
  team,
  onSaved,
  finalFocus,
}: TeamFormDialogProps) {
  return (
    <McDialog open={open} onOpenChange={onOpenChange}>
      <McDialogContent
        finalFocus={finalFocus}
        className="max-h-[calc(100dvh-2rem)] w-[min(32rem,calc(100%-2rem))] overflow-y-auto"
      >
        {/* Mounted only while open, so every opening starts from the team's current values. */}
        <TeamForm
          eventId={eventId}
          team={team}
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

interface TeamFormProps {
  eventId: string
  team?: Team
  /** Called with the saved team, or with nothing when the edit changed nothing (no request was sent). */
  onDone: (saved?: Team) => void
}

function TeamForm({ eventId, team, onDone }: TeamFormProps) {
  const [values, setValues] = useState<TeamFormValues>(() => ({
    name: team?.name ?? '',
    description: team?.description ?? '',
  }))
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string>()
  const createTeam = useCreateTeam()
  const updateTeam = useUpdateTeam()
  const isPending = createTeam.isPending || updateTeam.isPending

  function change(field: keyof TeamFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
  }

  async function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    setFormError(undefined)

    const result = teamFormSchema.safeParse(values)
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

    try {
      if (team) {
        const changes = toChanges(team, result.data)
        // Nothing to send: the team already looks like this, so the dialog just closes.
        onDone(
          Object.keys(changes).length === 0
            ? undefined
            : await updateTeam.mutateAsync({ id: team.id, changes }),
        )
      } else {
        onDone(await createTeam.mutateAsync({ eventId, ...result.data }))
      }
    } catch (error) {
      const { message, fields } = toTeamError(error)
      setFormError(message)
      setErrors(fields)
    }
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <McDialogHeader>
        <McDialogTitle>{team ? 'Edit the team' : 'New team'}</McDialogTitle>
        <McDialogDescription>
          Teams group the participants of the event's competition. People are
          assigned to them later.
        </McDialogDescription>
      </McDialogHeader>

      {formError && (
        <McAlert
          variant="destructive"
          title={team ? 'The team was not saved' : 'The team was not created'}
          description={formError}
        />
      )}

      <McInput
        name="name"
        label="Name"
        required
        autoComplete="off"
        maxLength={NAME_MAX}
        value={values.name}
        onChange={(e) => change('name', e.target.value)}
        error={errors.name}
      />

      <McTextarea
        name="description"
        label="Description"
        description="Optional. For example the track or the project."
        rows={3}
        maxLength={DESCRIPTION_MAX}
        value={values.description}
        onChange={(e) => change('description', e.target.value)}
        error={errors.description}
      />

      <McDialogFooter className="pb-0">
        <McDialogClose
          render={
            <McButton type="button" variant="secondary" className="min-h-11">
              Cancel
            </McButton>
          }
        />
        <McButton type="submit" disabled={isPending} className="min-h-11">
          {isPending ? 'Saving…' : team ? 'Save changes' : 'Create team'}
        </McButton>
      </McDialogFooter>
    </form>
  )
}
