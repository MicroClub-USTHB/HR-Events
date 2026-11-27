import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import {
  eventDetailOptions,
  eventListOptions,
  useArchiveEvent,
  useCreateEvent,
  useUpdateEvent,
} from '@/features/events'
import { eventDto } from '../../../mocks/handlers'

// A fresh client per test; the test reads and seeds its cache directly.
function setup() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  }
  return { queryClient, wrapper: Wrapper }
}

const listFilters = { page: 1, pageSize: 20, includeArchived: false }

describe('event mutations', () => {
  it('creates an event, returns it as a UI event and stores it for its detail page', async () => {
    const { queryClient, wrapper } = setup()
    const { result } = renderHook(() => useCreateEvent(), { wrapper })

    const event = await result.current.mutateAsync({
      name: 'CTF',
      startsAt: new Date('2026-12-05T09:00:00.000Z'),
      endsAt: new Date('2026-12-05T18:00:00.000Z'),
      location: 'USTHB',
      description: '',
    })

    expect(event.startsAt).toEqual(new Date('2026-12-05T09:00:00.000Z'))
    expect(
      queryClient.getQueryData(eventDetailOptions(event.id).queryKey)?.name,
    ).toBe('CTF')
  })

  it('updates the detail entry with the answer and marks the lists stale', async () => {
    const { queryClient, wrapper } = setup()
    await queryClient.fetchQuery(eventListOptions(listFilters))
    const { result } = renderHook(() => useUpdateEvent(), { wrapper })

    await result.current.mutateAsync({
      id: eventDto.id,
      changes: { name: 'CTF finals' },
    })

    expect(
      queryClient.getQueryData(eventDetailOptions(eventDto.id).queryKey)?.id,
    ).toBe(eventDto.id)
    expect(
      queryClient.getQueryState(eventListOptions(listFilters).queryKey)
        ?.isInvalidated,
    ).toBe(true)
  })

  it('archives an event and returns it archived', async () => {
    const { queryClient, wrapper } = setup()
    const { result } = renderHook(() => useArchiveEvent(), { wrapper })

    const event = await result.current.mutateAsync(eventDto.id)

    expect(event.archived).toBe(true)
    expect(
      queryClient.getQueryData(eventDetailOptions(eventDto.id).queryKey)
        ?.archivedAt,
    ).not.toBeNull()
  })
})
