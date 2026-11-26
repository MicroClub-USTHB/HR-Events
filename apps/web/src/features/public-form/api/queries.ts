import { queryOptions, useQuery } from '@tanstack/react-query'
import { toPublicForm } from './mappers'
import { publicFormKeys } from './keys'
import { publicFormsService } from './service'

export const publicFormOptions = (slug: string) =>
  queryOptions({
    queryKey: publicFormKeys.detail(slug),
    queryFn: () => publicFormsService.get(slug),
    select: toPublicForm,
    // Every failure is answered by a page with an explicit retry; retrying a 404, 410 or 429 only wastes the limit.
    retry: false,
    // The definition of an open form rarely changes, and the API freezes it once opened.
    staleTime: 60 * 1000,
    // The public routes are rate-limited per IP; a whole room can share one address, so focus/reconnect
    // refetches would spend that shared budget for data that cannot change.
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    // Offline, the fetch must fail fast (ApiError status 0) so the page shows its retry instead of the skeleton.
    networkMode: 'always',
  })

export const usePublicForm = (slug: string, enabled = true) =>
  useQuery({ ...publicFormOptions(slug), enabled })
