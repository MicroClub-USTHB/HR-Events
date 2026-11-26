import { QueryClient } from '@tanstack/react-query'
import { createMemoryHistory, createRouter } from '@tanstack/react-router'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { routeTree } from '@/routeTree.gen'
import { apiUrl, corsHeaders } from '../../mocks/handlers'
import { server } from '../../mocks/server'

// The real route tree: the dashboard guard and the login page's "already signed in" check together.
async function openWithoutSession(path: string) {
  let meCalls = 0
  server.use(
    http.get(`${apiUrl}/v1/staff/auth/me`, () => {
      meCalls += 1
      return HttpResponse.json(
        { statusCode: 50001, message: 'Authentication required' },
        { status: 401, headers: corsHeaders },
      )
    }),
  )
  const router = createRouter({
    routeTree,
    context: { queryClient: new QueryClient() },
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  await router.load()
  // Give any second redirect or refetch time to show itself.
  await new Promise((resolve) => setTimeout(resolve, 300))
  return { router, meCalls: () => meCalls }
}

describe('signing in after the session expired', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('redirects to the login page once, without a full page load, and stays there', async () => {
    // jsdom reports a full-page redirect as "not implemented", so any second redirect by apiClient would show up here.
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { router, meCalls } = await openWithoutSession('/dashboard/events')

    expect(router.state.location.pathname).toBe('/login')
    expect(router.state.status).toBe('idle')
    // One check by the dashboard guard, one by the login page; no loop.
    expect(meCalls()).toBe(2)
    const pageLoads = error.mock.calls.filter((call) =>
      String(call[0]).includes('navigation'),
    )
    expect(pageLoads).toHaveLength(0)
  })
})
