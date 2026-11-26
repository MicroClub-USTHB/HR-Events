import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { submissionKeys } from '@/features/submissions'
import { usePullSubmissions } from '@/features/submissions/api/mutations'
import { apiUrl, corsHeaders } from '../../../mocks/handlers'
import { server } from '../../../mocks/server'

const formId = '5e0a1b2c-0000-4000-8000-000000000001'
const submissionId = '5e0a1b2c-0000-4000-8000-000000000002'

describe('submission mutations', () => {
  it('marks the responses lists and details stale after a pull', async () => {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    })
    function wrapper({ children }: { children: ReactNode }) {
      return (
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      )
    }
    const listKey = submissionKeys.list({ formId, page: 1, pageSize: 20 })
    const detailKey = submissionKeys.detail(submissionId)
    queryClient.setQueryData(listKey, { data: [], total: 0 })
    queryClient.setQueryData(detailKey, { id: submissionId })
    server.use(
      http.post(`${apiUrl}/v1/staff/submission/pull/${formId}`, () =>
        HttpResponse.json(
          {
            data: {
              formId,
              newSubmissions: 1,
              skipped: 0,
              unlinked: 0,
              lastPulledAt: '2026-11-20T10:15:00.000Z',
            },
          },
          { headers: corsHeaders },
        ),
      ),
    )
    const { result } = renderHook(() => usePullSubmissions(formId), {
      wrapper,
    })

    await result.current.mutateAsync()

    expect(queryClient.getQueryState(listKey)?.isInvalidated).toBe(true)
    expect(queryClient.getQueryState(detailKey)?.isInvalidated).toBe(true)
  })
})
