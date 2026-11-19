import {
  queryOptions,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import type { EmailDeliveryDto } from '@hr-event/contracts'
import type { PaginatedResponse } from '@/shared/types'
import { SEND_STATUSES } from '../types'
import type {
  DeliveryCounts,
  DeliveryFilters,
  SendStatus,
  TemplateKind,
} from '../types'
import { emailSendsKeys, emailTemplatesKeys } from './keys'
import { toEmailDelivery, toEmailTemplate } from './mappers'
import { emailSendsService, emailTemplatesService } from './service'

// The cache holds the wire data; select maps it for each reader. Every change made here refreshes the lists,
// and templates are edited rarely, so a list stays fresh for a while.
export const emailTemplateListOptions = (eventId: string | null) =>
  queryOptions({
    queryKey: emailTemplatesKeys.list(eventId),
    queryFn: () => emailTemplatesService.list(eventId),
    staleTime: 60 * 1000,
    select: (templates) => templates.map(toEmailTemplate),
  })

/** The shared defaults (eventId null), or the defaults plus that event's overrides. */
export const useEmailTemplates = (eventId: string | null) =>
  useQuery(emailTemplateListOptions(eventId))

export const DELIVERY_PAGE_SIZE = 20

/** How often the deliveries are read again while some are still queued or being sent. */
export const DELIVERY_POLL_MS = 5000

export const emailDeliveryListOptions = (
  eventId: string,
  filters: DeliveryFilters,
) =>
  queryOptions({
    queryKey: emailSendsKeys.list(eventId, filters),
    queryFn: () =>
      emailSendsService.list({
        eventId,
        kind: filters.kind,
        status: filters.status,
        page: filters.page,
        pageSize: DELIVERY_PAGE_SIZE,
      }),
    select: (page) => ({ ...page, data: page.data.map(toEmailDelivery) }),
    // The previous page stays on screen while the next one loads, but never another event's deliveries.
    placeholderData: (previous, previousQuery) => {
      const [, previousEventId] = previousQuery?.queryKey ?? []
      return previousEventId === eventId ? previous : undefined
    },
  })

// A count is the total of a one-row page: the API has no separate count endpoint.
export const emailDeliveryCountOptions = (
  eventId: string,
  kind: TemplateKind,
  status: SendStatus,
) =>
  queryOptions({
    queryKey: emailSendsKeys.count(eventId, kind, status),
    queryFn: () =>
      emailSendsService.list({ eventId, kind, status, page: 1, pageSize: 1 }),
    select: (page) => page.total,
  })

// While a delivery of this kind is queued or being sent, every reader of it polls; once none is, polling stops.
// Read from the cache, so the decision follows the latest counts whichever query fetched them.
function pollWhileInFlight(
  queryClient: QueryClient,
  eventId: string,
  kind: TemplateKind,
) {
  return () => {
    const inFlight = (['pending', 'sending'] as const).some(
      (status) =>
        (queryClient.getQueryData<PaginatedResponse<EmailDeliveryDto>>(
          emailSendsKeys.count(eventId, kind, status),
        )?.total ?? 0) > 0,
    )
    return inFlight ? DELIVERY_POLL_MS : false
  }
}

/** A page of the deliveries; refreshed live while some of its kind are still on their way. */
export function useEmailDeliveries(eventId: string, filters: DeliveryFilters) {
  const queryClient = useQueryClient()
  return useQuery({
    ...emailDeliveryListOptions(eventId, filters),
    refetchInterval: pollWhileInFlight(queryClient, eventId, filters.kind),
  })
}

export interface DeliveryCountsResult {
  /** Undefined until every count has been read once. */
  counts: DeliveryCounts | undefined
  /** Some count could not be read. */
  isError: boolean
  isFetching: boolean
  refetch: () => void
}

/** Per status, how many deliveries of the kind the event has; refreshed live while some are on their way. */
export function useDeliveryCounts(
  eventId: string,
  kind: TemplateKind,
): DeliveryCountsResult {
  const queryClient = useQueryClient()
  return useQueries({
    queries: SEND_STATUSES.map((status) => ({
      ...emailDeliveryCountOptions(eventId, kind, status),
      refetchInterval: pollWhileInFlight(queryClient, eventId, kind),
    })),
    combine: (results) => {
      // results follow SEND_STATUSES, the order the queries were given in.
      const totalOf = (status: SendStatus) =>
        results[SEND_STATUSES.indexOf(status)]?.data
      const complete = results.every((result) => result.data !== undefined)
      return {
        counts: complete
          ? {
              pending: totalOf('pending') ?? 0,
              sending: totalOf('sending') ?? 0,
              sent: totalOf('sent') ?? 0,
              failed: totalOf('failed') ?? 0,
            }
          : undefined,
        isError: results.some((result) => result.isError),
        isFetching: results.some((result) => result.isFetching),
        refetch: () => {
          for (const result of results) {
            void result.refetch()
          }
        },
      }
    },
  })
}
