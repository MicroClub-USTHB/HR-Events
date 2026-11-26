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
import { McInput } from '@/shared/components/ui/mc-input'
import { toDiscordError } from '../api/mappers'
import { useLinkDiscord } from '../api/mutations'
import { DISCORD_ID_PATTERN, DISCORD_INVITE_PATTERN } from '../lib/limits'

const linkFormSchema = z.object({
  guildId: z
    .string()
    .trim()
    .min(1, 'Enter the server ID.')
    .regex(DISCORD_ID_PATTERN, 'A server ID is 17 to 20 digits.'),
  inviteUrl: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || DISCORD_INVITE_PATTERN.test(value),
      'Use a link like https://discord.gg/abc123.',
    ),
})

type LinkFormValues = z.input<typeof linkFormSchema>
type FieldErrors = Partial<Record<string, string>>

interface DiscordLinkDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  eventId: string
  /** Called once the API linked the server; the dialog then closes. */
  onLinked?: () => void
}

export function DiscordLinkDialog({
  open,
  onOpenChange,
  eventId,
  onLinked,
}: DiscordLinkDialogProps) {
  return (
    <McDialog open={open} onOpenChange={onOpenChange}>
      <McDialogContent className="max-h-[calc(100dvh-2rem)] w-[min(32rem,calc(100%-2rem))] overflow-y-auto">
        {/* Mounted only while open, so every opening starts empty. */}
        <LinkForm
          eventId={eventId}
          onDone={() => {
            onOpenChange(false)
            onLinked?.()
          }}
        />
      </McDialogContent>
    </McDialog>
  )
}

function LinkForm({
  eventId,
  onDone,
}: {
  eventId: string
  onDone: () => void
}) {
  const [values, setValues] = useState<LinkFormValues>({
    guildId: '',
    inviteUrl: '',
  })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string>()
  const linkDiscord = useLinkDiscord(eventId)

  function change(field: keyof LinkFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
  }

  async function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    setFormError(undefined)

    const result = linkFormSchema.safeParse(values)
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
      await linkDiscord.mutateAsync(result.data)
      onDone()
    } catch (error) {
      const { message, fields } = toDiscordError(error)
      setFormError(message)
      setErrors(fields)
    }
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <McDialogHeader>
        <McDialogTitle>Link a Discord server</McDialogTitle>
        <McDialogDescription>
          Someone creates the server and invites the Micro Club bot first:
          Discord does not let bots create servers. Then paste its ID here.
        </McDialogDescription>
      </McDialogHeader>

      {formError && (
        <McAlert
          variant="destructive"
          title="The server was not linked"
          description={formError}
        />
      )}

      <McInput
        name="guildId"
        label="Server ID"
        description="In Discord: turn on Developer Mode, right-click the server, then Copy Server ID."
        required
        inputMode="numeric"
        autoComplete="off"
        value={values.guildId}
        onChange={(e) => change('guildId', e.target.value)}
        error={errors.guildId}
      />

      <McInput
        name="inviteUrl"
        label="Invite link"
        description="Optional. Without one, an invite is created when the server is set up."
        type="url"
        autoComplete="off"
        placeholder="https://discord.gg/…"
        value={values.inviteUrl}
        onChange={(e) => change('inviteUrl', e.target.value)}
        error={errors.inviteUrl}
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
          disabled={linkDiscord.isPending}
          className="min-h-11"
        >
          {linkDiscord.isPending ? 'Linking…' : 'Link server'}
        </McButton>
      </McDialogFooter>
    </form>
  )
}
