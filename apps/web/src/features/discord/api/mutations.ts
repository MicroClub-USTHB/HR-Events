import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import type { DiscordDto, DiscordLayoutDto } from '@hr-event/contracts'
import type { DiscordLayoutInput, LinkDiscordInput } from '../types'
import { discordKeys } from './keys'
import {
  toDiscordLayout,
  toDiscordLayoutDto,
  toEventDiscord,
  toLinkDiscordDto,
} from './mappers'
import { discordLayoutListOptions } from './queries'
import { discordService } from './service'

// The API answers with the event's Discord after the change. It goes straight into the cache, so the tab
// is already right when the caller shows its toast; the caller gets the UI shape.
function storeDiscord(
  queryClient: QueryClient,
  eventId: string,
  dto: DiscordDto,
) {
  queryClient.setQueryData<DiscordDto | null>(discordKeys.detail(eventId), dto)
  return toEventDiscord(dto)
}

export function useLinkDiscord(eventId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: LinkDiscordInput) =>
      storeDiscord(
        queryClient,
        eventId,
        await discordService.link(eventId, toLinkDiscordDto(input)),
      ),
  })
}

// Unlinking removes the row: the event has no Discord any more.
export function useUnlinkDiscord(eventId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      await discordService.unlink(eventId)
      queryClient.setQueryData<DiscordDto | null>(
        discordKeys.detail(eventId),
        null,
      )
    },
  })
}

// A run that fails midway keeps what it created, so the state is read again after a failure:
// the tab then lists the created items and offers a retry, which skips them.
export function useProvisionDiscord(eventId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (layoutTemplateId: string) =>
      storeDiscord(
        queryClient,
        eventId,
        await discordService.provision(eventId, { layoutTemplateId }),
      ),
    onError: () =>
      queryClient.invalidateQueries({ queryKey: discordKeys.detail(eventId) }),
  })
}

// Creating it twice is safe: the API answers with the existing one.
export function useCreateDiscordScheduledEvent(eventId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () =>
      storeDiscord(
        queryClient,
        eventId,
        await discordService.createScheduledEvent(eventId),
      ),
  })
}

// The answered template goes into the list at once; the list is then read again in the background
// (not awaited) in case someone else changed it meanwhile.
function storeLayouts(
  queryClient: QueryClient,
  update: (layouts: DiscordLayoutDto[]) => DiscordLayoutDto[],
) {
  const { queryKey } = discordLayoutListOptions()
  queryClient.setQueryData(queryKey, (layouts) => layouts && update(layouts))
  void queryClient.invalidateQueries({ queryKey })
}

// The layout mutations answer with the UI shape, so the caller can name the template in its toast.
export function useCreateDiscordLayout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: DiscordLayoutInput) => {
      const dto = await discordService.createLayout(toDiscordLayoutDto(input))
      storeLayouts(queryClient, (layouts) => [...layouts, dto])
      return toDiscordLayout(dto)
    },
  })
}

export function useUpdateDiscordLayout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id: string
      input: DiscordLayoutInput
    }) => {
      const dto = await discordService.updateLayout(
        id,
        toDiscordLayoutDto(input),
      )
      storeLayouts(queryClient, (layouts) =>
        layouts.map((layout) => (layout.id === dto.id ? dto : layout)),
      )
      return toDiscordLayout(dto)
    },
  })
}

// Deleting a template never touches an event already provisioned from it: the event keeps its created items.
export function useDeleteDiscordLayout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const dto = await discordService.deleteLayout(id)
      storeLayouts(queryClient, (layouts) =>
        layouts.filter((layout) => layout.id !== dto.id),
      )
      return toDiscordLayout(dto)
    },
  })
}
