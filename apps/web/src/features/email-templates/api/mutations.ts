import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { emailTemplatesKeys } from './keys'
import { toEmailTemplate, toTemplatePreview } from './mappers'
import { emailTemplatesService } from './service'
import type { TemplateKind, TemplateScope, TemplateText } from '../types'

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
