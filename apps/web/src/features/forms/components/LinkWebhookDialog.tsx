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
import { toast } from '@/shared/components/ui/mc-sonner'
import { toFormError } from '../api/mappers'
import { useLinkWebhook } from '../api/mutations'
import type { EventForm } from '../types'

const linkSchema = z.object({
  webhookId: z.string().trim().min(1, 'Enter the webhook id.'),
  signingSecret: z.string().trim().min(1, 'Paste the signing secret.'),
})

type FieldErrors = Partial<Record<string, string>>

interface LinkWebhookDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  form: EventForm
}

// The interim bridge (MCID change M2): until MCID lets a project create webhooks, an admin creates one and
// HR pastes its id and secret here. The secret is write-only: never shown again, never logged, never cached.
export function LinkWebhookDialog({
  open,
  onOpenChange,
  form,
}: LinkWebhookDialogProps) {
  return (
    <McDialog open={open} onOpenChange={onOpenChange}>
      <McDialogContent className="max-h-[calc(100dvh-2rem)] w-[min(32rem,calc(100%-2rem))] overflow-y-auto">
        {/* Mounted only while open, so the secret leaves memory when the dialog closes. */}
        <LinkWebhookForm form={form} onDone={() => onOpenChange(false)} />
      </McDialogContent>
    </McDialog>
  )
}

function LinkWebhookForm({
  form,
  onDone,
}: {
  form: EventForm
  onDone: () => void
}) {
  const [webhookId, setWebhookId] = useState('')
  const [signingSecret, setSigningSecret] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string>()
  const linkWebhook = useLinkWebhook(form.id)

  async function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    setFormError(undefined)
    const result = linkSchema.safeParse({ webhookId, signingSecret })
    if (!result.success) {
      const { fieldErrors } = z.flattenError(result.error)
      setErrors({
        webhookId: fieldErrors.webhookId?.[0],
        signingSecret: fieldErrors.signingSecret?.[0],
      })
      return
    }
    setErrors({})
    try {
      await linkWebhook.mutateAsync(result.data)
      setSigningSecret('')
      toast.success('The webhook is linked.')
      onDone()
    } catch (error) {
      const { message, fields } = toFormError(error)
      setFormError(message)
      setErrors(fields)
    }
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <McDialogHeader>
        <McDialogTitle>Link the MCID webhook</McDialogTitle>
        <McDialogDescription>
          {form.webhookLinked
            ? 'This form already has a webhook. Linking another one replaces it.'
            : 'Ask a Micro Club ID admin to create a webhook for this form, then paste its id and signing secret.'}
        </McDialogDescription>
      </McDialogHeader>

      {formError && (
        <McAlert
          variant="destructive"
          title="The webhook was not linked"
          description={formError}
        />
      )}

      <McInput
        name="webhookId"
        label="Webhook id"
        required
        autoComplete="off"
        className="font-mono"
        value={webhookId}
        onChange={(e) => setWebhookId(e.target.value)}
        error={errors.webhookId}
      />

      <McInput
        name="signingSecret"
        type="password"
        label="Signing secret"
        required
        // A secret is never offered to or kept by the browser's password manager.
        autoComplete="new-password"
        spellCheck={false}
        description="Stored encrypted by the API. It is never shown again."
        value={signingSecret}
        onChange={(e) => setSigningSecret(e.target.value)}
        error={errors.signingSecret}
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
          disabled={linkWebhook.isPending}
          className="min-h-11"
        >
          {linkWebhook.isPending ? 'Linking…' : 'Link webhook'}
        </McButton>
      </McDialogFooter>
    </form>
  )
}
