import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import {
  useDecideMutation,
  useReviewHistory,
  useSubmissionAnswers,
} from '@/features/review'
import { apiUrl, corsHeaders } from '../../../mocks/handlers'
import {
  mockPersonDto1,
  mockReviewDecisionDto,
  mockSubmissionDetailDto,
} from '../../../mocks/review'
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

const eventId = mockPersonDto1.eventId
const filters = { page: 1, pageSize: 20 }

describe('useDecideMutation', () => {
  it('invalidates every history page of the event, so the decision shows there', async () => {
    let historyRequests = 0
    server.use(
      http.get(`${apiUrl}/v1/staff/review/list`, () => {
        historyRequests += 1
        return HttpResponse.json(
          { data: [mockReviewDecisionDto], total: 1, page: 1, pageSize: 20 },
          { headers: corsHeaders },
        )
      }),
    )
    const { wrapper } = setup()
    const { result } = renderHook(
      () => ({
        history: useReviewHistory(eventId, filters),
        decide: useDecideMutation(eventId),
      }),
      { wrapper },
    )
    await waitFor(() => expect(result.current.history.isSuccess).toBe(true))
    expect(historyRequests).toBe(1)

    await act(() =>
      result.current.decide.mutateAsync({
        eventPersonId: mockPersonDto1.eventPersonId,
        outcome: 'accepted',
      }),
    )

    await waitFor(() => expect(historyRequests).toBe(2))
  })
})

describe('useSubmissionAnswers', () => {
  it('maps the answers for display', async () => {
    const { wrapper } = setup()
    const { result } = renderHook(
      () => useSubmissionAnswers(mockSubmissionDetailDto.id),
      { wrapper },
    )
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toHaveLength(
      mockSubmissionDetailDto.answers.length,
    )
    for (const answer of result.current.data ?? []) {
      expect(typeof answer.value).toBe('string')
    }
  })
})
