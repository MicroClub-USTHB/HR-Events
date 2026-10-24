// @vitest-environment node
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { authService } from '@/features/auth/api/service'
import { ApiError } from '@/shared/types'
import { apiUrl, meDto } from '../../../mocks/handlers'
import { server } from '../../../mocks/server'

describe('authService', () => {
  it('returns the signed-in member without the response envelope', async () => {
    await expect(authService.me()).resolves.toEqual(meDto)
  })

  it('rejects with a 401 ApiError when there is no session', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/auth/me`, () =>
        HttpResponse.json(
          { statusCode: 50001, message: 'Authentication required' },
          { status: 401 },
        ),
      ),
    )

    const error: unknown = await authService.me().catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 401 })
  })

  it('signs out with a POST to the logout route', async () => {
    let method = ''
    server.use(
      http.all(`${apiUrl}/v1/staff/auth/logout`, ({ request }) => {
        method = request.method
        return new HttpResponse(null, { status: 204 })
      }),
    )

    await expect(authService.logout()).resolves.toBeUndefined()
    expect(method).toBe('POST')
  })
})
