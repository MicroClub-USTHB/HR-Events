import { useState, useId } from 'react'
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
import { McInput } from '@/shared/components/ui/mc-input'
import {
  McSelect,
  McSelectContent,
  McSelectItem,
  McSelectTrigger,
  McSelectValue,
} from '@/shared/components/ui/mc-select'
import { McTextarea } from '@/shared/components/ui/mc-textarea'
import { toast } from '@/shared/components/ui/mc-sonner'
import { toReviewError } from '../api/mappers'
import { useAddDirectlyMutation } from '../api/mutations'
import type { ReviewTeamOption, ReviewWorkflowOption } from '../types'

const discordIdPattern = /^\d{17,20}$/
const NO_TEAM = 'none'

const directAddSchema = z.object({
  workflowId: z.string().min(1, 'Please select a workflow.'),
  name: z
    .string()
    .trim()
    .min(1, 'Name is required.')
    .max(120, 'Name must be 120 characters or fewer.'),
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address.')
    .max(254, 'Email must be 254 characters or fewer.'),
  discordId: z
    .string()
    .trim()
    .refine((val) => !val || discordIdPattern.test(val), {
      message: 'Discord ID must be a 17-20 digit snowflake ID.',
    })
    .optional(),
  organization: z
    .string()
    .trim()
    .max(120, 'Organization must be 120 characters or fewer.')
    .optional(),
  teamId: z.string().optional(),
  reason: z
    .string()
    .trim()
    .max(1000, 'Reason must be 1000 characters or fewer.')
    .optional(),
})

interface AddPersonDirectlyDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  eventId: string
  workflows: ReviewWorkflowOption[]
  teams?: ReviewTeamOption[]
  onAdded?: () => void
}

export function AddPersonDirectlyDialog({
  open,
  onOpenChange,
  eventId,
  workflows,
  teams = [],
  onAdded,
}: AddPersonDirectlyDialogProps) {
  const [workflowId, setWorkflowId] = useState(workflows[0]?.id ?? '')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [discordId, setDiscordId] = useState('')
  const [organization, setOrganization] = useState('')
  const [teamId, setTeamId] = useState(NO_TEAM)
  const [reason, setReason] = useState('')

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string>()

  const workflowLabelId = useId()
  const teamLabelId = useId()
  const addDirectlyMutation = useAddDirectlyMutation(eventId)

  function resetForm() {
    setWorkflowId(workflows[0]?.id ?? '')
    setName('')
    setEmail('')
    setDiscordId('')
    setOrganization('')
    setTeamId(NO_TEAM)
    setReason('')
    setFieldErrors({})
    setFormError(undefined)
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      resetForm()
    }
    onOpenChange(nextOpen)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(undefined)

    const result = directAddSchema.safeParse({
      workflowId,
      name,
      email,
      discordId,
      organization,
      teamId: teamId === NO_TEAM ? undefined : teamId,
      reason,
    })

    if (!result.success) {
      const { fieldErrors: errs } = z.flattenError(result.error)
      setFieldErrors(
        Object.fromEntries(
          Object.entries(errs).map(([f, msgs]) => [f, msgs?.[0] ?? '']),
        ),
      )
      return
    }

    setFieldErrors({})

    try {
      await addDirectlyMutation.mutateAsync({
        eventId,
        workflowId: result.data.workflowId,
        name: result.data.name,
        email: result.data.email,
        discordId: result.data.discordId || null,
        organization: result.data.organization || null,
        teamId: result.data.teamId || null,
        reason: result.data.reason || null,
      })
      toast.success(`Directly admitted ${result.data.name}.`)
      handleOpenChange(false)
      onAdded?.()
    } catch (error) {
      const { message, fields } = toReviewError(error)
      setFormError(message)
      setFieldErrors(fields as Record<string, string>)
    }
  }

  return (
    <McDialog open={open} onOpenChange={handleOpenChange}>
      <McDialogContent className="max-h-[calc(100dvh-2rem)] w-[min(34rem,calc(100%-2rem))] overflow-y-auto">
        <form
          noValidate
          onSubmit={handleSubmit}
          className="flex flex-col gap-4"
        >
          <McDialogHeader>
            <McDialogTitle>Add person directly</McDialogTitle>
            <McDialogDescription>
              HR can directly admit a participant or staff member without a
              form. This records an accepted decision and moves them to the
              workflow’s accepted stage.
            </McDialogDescription>
          </McDialogHeader>

          {formError && (
            <McAlert
              variant="destructive"
              title="Could not add person"
              description={formError}
            />
          )}

          {/* Workflow selection */}
          <div className="flex flex-col gap-1.5">
            <span
              id={workflowLabelId}
              className="paragraph-sm font-medium text-foreground"
            >
              Workflow <span className="text-destructive">*</span>
            </span>
            <McSelect
              items={workflows.map((wf) => ({
                value: wf.id,
                label: wf.name,
              }))}
              value={workflowId}
              onValueChange={(val) => setWorkflowId(val ?? '')}
            >
              <McSelectTrigger
                aria-labelledby={workflowLabelId}
                className="min-h-11 w-full"
              >
                <McSelectValue placeholder="Select target workflow" />
              </McSelectTrigger>
              <McSelectContent>
                {workflows.map((wf) => (
                  <McSelectItem key={wf.id} value={wf.id}>
                    {wf.name}
                  </McSelectItem>
                ))}
              </McSelectContent>
            </McSelect>
            {fieldErrors.workflowId && (
              <p className="paragraph-xs text-destructive">
                {fieldErrors.workflowId}
              </p>
            )}
          </div>

          {/* Name */}
          <McInput
            id="direct-person-name"
            label={
              <span>
                Full name <span className="text-destructive">*</span>
              </span>
            }
            placeholder="e.g. Maya Chen"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              if (fieldErrors.name) {
                setFieldErrors((prev) => {
                  const next = { ...prev }
                  delete next.name
                  return next
                })
              }
            }}
            error={fieldErrors.name}
            required
            className="min-h-11"
          />

          {/* Email */}
          <McInput
            id="direct-person-email"
            type="email"
            label={
              <span>
                Email address <span className="text-destructive">*</span>
              </span>
            }
            placeholder="e.g. maya@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              if (fieldErrors.email) {
                setFieldErrors((prev) => {
                  const next = { ...prev }
                  delete next.email
                  return next
                })
              }
            }}
            error={fieldErrors.email}
            required
            className="min-h-11"
          />

          {/* Discord ID */}
          <McInput
            id="direct-person-discord"
            label="Discord ID (snowflake)"
            placeholder="17-20 digit user ID"
            value={discordId}
            onChange={(e) => {
              setDiscordId(e.target.value)
              if (fieldErrors.discordId) {
                setFieldErrors((prev) => {
                  const next = { ...prev }
                  delete next.discordId
                  return next
                })
              }
            }}
            error={fieldErrors.discordId}
            className="min-h-11"
          />

          {/* Organization */}
          <McInput
            id="direct-person-organization"
            label="Organization"
            placeholder="e.g. USTHB / Company name"
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            error={fieldErrors.organization}
            className="min-h-11"
          />

          {/* Team (optional) */}
          {teams.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <span
                id={teamLabelId}
                className="paragraph-sm font-medium text-foreground"
              >
                Team <span className="text-muted-foreground">(optional)</span>
              </span>
              <McSelect
                items={[
                  { value: NO_TEAM, label: 'No team' },
                  ...teams.map((t) => ({ value: t.id, label: t.name })),
                ]}
                value={teamId}
                onValueChange={(val) => setTeamId(val ?? NO_TEAM)}
              >
                <McSelectTrigger
                  aria-labelledby={teamLabelId}
                  className="min-h-11 w-full"
                >
                  <McSelectValue placeholder="Assign team" />
                </McSelectTrigger>
                <McSelectContent>
                  <McSelectItem value={NO_TEAM}>No team</McSelectItem>
                  {teams.map((t) => (
                    <McSelectItem key={t.id} value={t.id}>
                      {t.name}
                    </McSelectItem>
                  ))}
                </McSelectContent>
              </McSelect>
            </div>
          )}

          {/* Reason */}
          <McTextarea
            id="direct-person-reason"
            label="Reason / internal note"
            placeholder="Why is this person admitted directly?"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            error={fieldErrors.reason}
            maxLength={1000}
            rows={2}
          />

          <McDialogFooter className="pb-0">
            <McDialogClose
              render={
                <McButton
                  type="button"
                  variant="secondary"
                  className="min-h-11"
                  disabled={addDirectlyMutation.isPending}
                >
                  Cancel
                </McButton>
              }
            />
            <McButton
              type="submit"
              isLoading={addDirectlyMutation.isPending}
              className="min-h-11"
            >
              Add and admit
            </McButton>
          </McDialogFooter>
        </form>
      </McDialogContent>
    </McDialog>
  )
}
