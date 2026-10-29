import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import {
  eventListOptions,
  useEvent,
  useEvents,
  usePhases,
} from '@/features/events'
import { eventDto, phaseDto, secondPhaseDto } from '../../../mocks/handlers'

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  }
}

describe('events queries', () => {
  it('gives the list page with UI events and the paging totals', async () => {
    const { result } = renderHook(
      () => useEvents({ page: 1, pageSize: 20, includeArchived: false }),
      { wrapper: createWrapper() },
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.total).toBe(1)
    expect(result.current.data?.data[0]?.startsAt).toBeInstanceOf(Date)
    expect(result.current.data?.data[0]?.archived).toBe(false)
  })

  it('gives one event with real Dates', async () => {
    const { result } = renderHook(() => useEvent(eventDto.id), {
      wrapper: createWrapper(),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.endsAt).toEqual(new Date(eventDto.endsAt))
  })

  it('gives the phases in their order', async () => {
    const { result } = renderHook(() => usePhases(), {
      wrapper: createWrapper(),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.map((phase) => phase.name)).toEqual([
      phaseDto.name,
      secondPhaseDto.name,
    ])
  })

  it('shares one cache entry between a blank search and no search', () => {
    const base = { page: 1, pageSize: 20, includeArchived: false }

    expect(eventListOptions({ ...base, search: '  ' }).queryKey).toEqual(
      eventListOptions(base).queryKey,
    )
  })
})
