// @vitest-environment node
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { apiClient } from '@/shared/lib/api-client'
import { ApiError } from '@/shared/types'
import { apiUrl } from '../../mocks/handlers'
import { server } from '../../mocks/server'

describe('apiClient', () => {
  it('uses the configured base URL', async () => {
    const response = await apiClient.get('/v1/staff/event/list')

    expect(response.status).toBe(200)
  })

  it('turns an error response into an ApiError carrying status and message', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/event/get/x`, () =>
        HttpResponse.json({ message: 'Event not found' }, { status: 404 }),
      ),
    )

    await expect(apiClient.get('/v1/staff/event/get/x')).rejects.toMatchObject({
      status: 404,
      message: 'Event not found',
    })
    await expect(apiClient.get('/v1/staff/event/get/x')).rejects.toBeInstanceOf(
      ApiError,
    )
  })
})
