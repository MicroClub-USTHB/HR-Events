import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import {
  eventDetailOptions,
  eventListOptions,
  phaseListOptions,
  useArchiveEvent,
  useCreateEvent,
  useDeletePhase,
  useReorderPhases,
  useUpdateEvent,
} from '@/features/events'
import {
  apiUrl,
  corsHeaders,
  eventDto,
  phaseDto,
  secondPhaseDto,
} from '../../../mocks/handlers'
import { server } from '../../../mocks/server'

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
      changes: { phaseId: secondPhaseDto.id },
    })

    expect(
      queryClient.getQueryData(eventDetailOptions(eventDto.id).queryKey)
        ?.phaseId,
    ).toBe(secondPhaseDto.id)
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

describe('phase mutations', () => {
  const phaseKey = phaseListOptions().queryKey

  it('refreshes the phase list after a delete', async () => {
    const { queryClient, wrapper } = setup()
    await queryClient.fetchQuery(phaseListOptions())
    const { result } = renderHook(() => useDeletePhase(), { wrapper })

    await result.current.mutateAsync(phaseDto.id)

    expect(queryClient.getQueryState(phaseKey)?.isInvalidated).toBe(true)
  })

  it('shows the new order at once, before the API answers', async () => {
    const { queryClient, wrapper } = setup()
    await queryClient.fetchQuery(phaseListOptions())
    let answer = () => {}
    const answered = new Promise<void>((resolve) => {
      answer = resolve
    })
    server.use(
      http.put(`${apiUrl}/v1/staff/event-phase/reorder`, async () => {
        await answered
        return HttpResponse.json(
          {
            data: [
              { ...secondPhaseDto, position: 1 },
              { ...phaseDto, position: 2 },
            ],
          },
          { headers: corsHeaders },
        )
      }),
    )
    const { result } = renderHook(() => useReorderPhases(), { wrapper })

    result.current.mutate([secondPhaseDto.id, phaseDto.id])

    await waitFor(() =>
      expect(queryClient.getQueryData(phaseKey)).toEqual([
        { ...secondPhaseDto, position: 1 },
        { ...phaseDto, position: 2 },
      ]),
    )
    expect(result.current.isPending).toBe(true)
    answer()
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
  })

  it('puts the previous order back when the API refuses the reorder', async () => {
    const { queryClient, wrapper } = setup()
    await queryClient.fetchQuery(phaseListOptions())
    server.use(
      http.put(`${apiUrl}/v1/staff/event-phase/reorder`, () =>
        HttpResponse.json(
          {
            statusCode: 51006,
            message: 'The reorder must name every phase exactly once',
          },
          { status: 400, headers: corsHeaders },
        ),
      ),
    )
    const { result } = renderHook(() => useReorderPhases(), { wrapper })

    result.current.mutate([secondPhaseDto.id, phaseDto.id])

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(queryClient.getQueryData(phaseKey)).toEqual([
      phaseDto,
      secondPhaseDto,
    ])
  })
})
