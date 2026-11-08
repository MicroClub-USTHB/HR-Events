import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { peopleKeys, usePeople, useUpdatePerson } from '@/features/people'
import {
  apiUrl,
  corsHeaders,
  eventDto,
  participantPersonDto,
} from '../../../mocks/handlers'
import { server } from '../../../mocks/server'

function setup() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return { queryClient, wrapper }
}

const filters = { page: 1, pageSize: 20 }
const otherEventId = '5d6e7f80-1a2b-4c3d-8e9f-0a1b2c3d4e5f'

describe('usePeople', () => {
  it("never shows one event's people while another event's list loads", async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/person/list`, async ({ request }) => {
        if (new URL(request.url).searchParams.get('eventId') === otherEventId) {
          await delay('infinite')
        }
        return HttpResponse.json(
          { data: [participantPersonDto], total: 1, page: 1, pageSize: 20 },
          { headers: corsHeaders },
        )
      }),
    )
    const { wrapper } = setup()
    const { result, rerender } = renderHook(
      ({ eventId }) => usePeople(eventId, filters),
      { wrapper, initialProps: { eventId: eventDto.id } },
    )
    await waitFor(() => expect(result.current.data?.total).toBe(1))

    rerender({ eventId: otherEventId })

    expect(result.current.data).toBeUndefined()
  })

  it('keeps the previous page on screen within one event', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/person/list`, async ({ request }) => {
        if (new URL(request.url).searchParams.get('page') === '2') {
          await delay('infinite')
        }
        return HttpResponse.json(
          { data: [participantPersonDto], total: 21, page: 1, pageSize: 20 },
          { headers: corsHeaders },
        )
      }),
    )
    const { wrapper } = setup()
    const { result, rerender } = renderHook(
      ({ page }) => usePeople(eventDto.id, { page, pageSize: 20 }),
      { wrapper, initialProps: { page: 1 } },
    )
    await waitFor(() => expect(result.current.data?.total).toBe(21))

    rerender({ page: 2 })

    expect(result.current.isPlaceholderData).toBe(true)
    expect(result.current.data?.data[0]?.name).toBe('Amina K.')
  })
})

describe('useUpdatePerson', () => {
  it("drops the person's outdated detail cached for another event", async () => {
    const { queryClient, wrapper } = setup()
    const inOtherEvent = {
      ...participantPersonDto,
      eventPersonId: 'other-event-person',
      eventId: otherEventId,
    }
    const someoneElse = {
      ...participantPersonDto,
      eventPersonId: 'someone-else',
      personId: 'another-person',
    }
    queryClient.setQueryData(
      peopleKeys.detail(inOtherEvent.eventPersonId),
      inOtherEvent,
    )
    queryClient.setQueryData(
      peopleKeys.detail(someoneElse.eventPersonId),
      someoneElse,
    )
    const { result } = renderHook(() => useUpdatePerson(), { wrapper })

    await act(() =>
      result.current.mutateAsync({
        id: participantPersonDto.eventPersonId,
        changes: { name: 'Amina Kaci' },
      }),
    )

    expect(
      queryClient.getQueryData(peopleKeys.detail(inOtherEvent.eventPersonId)),
    ).toBeUndefined()
    // Another person's detail is untouched; the edited one holds the new name.
    expect(
      queryClient.getQueryData(peopleKeys.detail(someoneElse.eventPersonId)),
    ).toEqual(someoneElse)
    expect(
      queryClient.getQueryData(
        peopleKeys.detail(participantPersonDto.eventPersonId),
      ),
    ).toMatchObject({ name: 'Amina Kaci' })
  })
})

describe('useUpdatePerson and the identity mismatches', () => {
  it('reads the mismatches again after an edit: it may have corrected one side', async () => {
    const { queryClient, wrapper } = setup()
    const mismatchKey = peopleKeys.mismatchList(eventDto.id, 1)
    queryClient.setQueryData(mismatchKey, {
      data: [],
      total: 0,
      page: 1,
      pageSize: 10,
    })
    const { result } = renderHook(() => useUpdatePerson(), { wrapper })

    await act(() =>
      result.current.mutateAsync({
        id: participantPersonDto.eventPersonId,
        changes: { email: 'amina.k@example.com' },
      }),
    )

    expect(queryClient.getQueryState(mismatchKey)?.isInvalidated).toBe(true)
  })
})
