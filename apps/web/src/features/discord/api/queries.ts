import { queryOptions, useQuery } from '@tanstack/react-query'
import { discordKeys } from './keys'
import { toDiscordLayout, toEventDiscord } from './mappers'
import { discordService } from './service'

// The cache holds the wire data; select maps it for each reader. `data` is null when the event has no Discord.
export const eventDiscordOptions = (eventId: string) =>
  queryOptions({
    queryKey: discordKeys.detail(eventId),
    queryFn: () => discordService.get(eventId),
    select: toEventDiscord,
  })

export const useEventDiscord = (eventId: string) =>
  useQuery(eventDiscordOptions(eventId))

// Templates rarely change and every change made here refreshes the list, so it stays fresh for a while.
export const discordLayoutListOptions = () =>
  queryOptions({
    queryKey: discordKeys.layoutList(),
    queryFn: () => discordService.listLayouts(),
    staleTime: 5 * 60 * 1000,
    select: (layouts) => layouts.map(toDiscordLayout),
  })

export const useDiscordLayouts = () => useQuery(discordLayoutListOptions())
