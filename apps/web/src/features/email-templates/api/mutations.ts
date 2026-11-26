import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { emailSendsKeys, emailTemplatesKeys } from './keys'
import {
  toEmailDelivery,
  toEmailTemplate,
  toResendOutcome,
  toSendOutcome,
  toSendPreview,
  toSendTargetDto,
  toTemplatePreview,
} from './mappers'
import { emailSendsService, emailTemplatesService } from './service'
import type {
  SendTarget,
  TemplateKind,
  TemplateScope,
  TemplateText,
} from '../types'

// Every list holds the shared defaults, so any change refreshes all of them. Awaited, so the screen shows the
// change by the time the caller closes its dialog and shows its toast.
const refreshLists = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({ queryKey: emailTemplatesKeys.lists() })

export function useCreateEmailTemplate() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: TemplateScope & TemplateText) => {
      const dto = await emailTemplatesService.create(input)
      await refreshLists(queryClient)
      return toEmailTemplate(dto)
    },
  })
}

export function useUpdateEmailTemplate() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...text }: TemplateText & { id: string }) => {
      const dto = await emailTemplatesService.update(id, text)
      await refreshLists(queryClient)
      return toEmailTemplate(dto)
    },
  })
}

/** Removing an event's override makes the event fall back to the default. */
export function useDeleteEmailTemplate() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const dto = await emailTemplatesService.remove(id)
      await refreshLists(queryClient)
      return toEmailTemplate(dto)
    },
  })
}

// A preview is computed, not stored, so it is a mutation (POST) whose result the editor shows until the text changes.
export function usePreviewEmailTemplate() {
  return useMutation({
    mutationFn: async (
      input: TemplateText & {
        kind: TemplateKind
        /** A real event fills the event variables; null uses the API's sample event. */
        eventId: string | null
        sample?: { personType: string }
      },
    ) => {
      const { eventId, ...rest } = input
      const dto = await emailTemplatesService.preview(
        eventId ? { ...rest, eventId } : rest,
      )
      return toTemplatePreview(dto)
    },
  })
}

// Every count and page of the event's deliveries changes after a send or a resend. Awaited, so the progress
// is on screen by the time the caller shows its toast.
const refreshDeliveries = (queryClient: QueryClient, eventId: string) =>
  queryClient.invalidateQueries({ queryKey: emailSendsKeys.event(eventId) })

/** Who would receive the email and how it reads: computed, not stored, so a POST the composer shows until the choice changes. */
export function usePreviewSend() {
  return useMutation({
    mutationFn: async (target: SendTarget) =>
      toSendPreview(await emailSendsService.preview(toSendTargetDto(target))),
  })
}

export function useSendEmails() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (target: SendTarget) => {
      const dto = await emailSendsService.send(toSendTargetDto(target))
      await refreshDeliveries(queryClient, target.eventId)
      return toSendOutcome(dto)
    },
  })
}

/** Requeues one failed delivery for a fresh round of attempts. */
export function useResendEmail() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, eventId }: { id: string; eventId: string }) => {
      const dto = await emailSendsService.resend(id)
      await refreshDeliveries(queryClient, eventId)
      return toEmailDelivery(dto)
    },
  })
}

/** Requeues every failed delivery of an event and kind; the others are left alone. */
export function useResendFailedEmails() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: { eventId: string; kind: TemplateKind }) => {
      const dto = await emailSendsService.resendFailed(input)
      await refreshDeliveries(queryClient, input.eventId)
      return toResendOutcome(dto)
    },
  })
}
