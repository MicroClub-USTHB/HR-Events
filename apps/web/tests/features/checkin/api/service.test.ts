// @vitest-environment node
import { http, HttpResponse, delay } from 'msw'
import { describe, expect, it } from 'vitest'
import { EnumCheckinStatusCodeError } from '@hr-event/contracts'
import { checkinService } from '@/features/checkin/api/service'
import { ApiError } from '@/shared/types'
import { apiUrl, eventDto } from '../../../mocks/handlers'
import {
  arrivedAttendanceDto,
  checkedInDto,
  reissueDto,
  scanTokenValue,
} from '../../../mocks/checkin'
import { server } from '../../../mocks/server'

describe('checkinService', () => {
  it('sends the token and the event, and unwraps the scan answer', async () => {
    let body: unknown
    server.use(
      http.post(`${apiUrl}/v1/staff/checkin/scan`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ data: checkedInDto })
      }),
    )

    await expect(
      checkinService.scan({ token: scanTokenValue, eventId: eventDto.id }),
    ).resolves.toEqual(checkedInDto)
    expect(body).toEqual({ token: scanTokenValue, eventId: eventDto.id })
  })

  it('turns a refused scan into an ApiError carrying the statusCode', async () => {
    server.use(
      http.post(`${apiUrl}/v1/staff/checkin/scan`, () =>
        HttpResponse.json(
          { statusCode: EnumCheckinStatusCodeError.wrongEvent },
          { status: 409 },
        ),
      ),
    )

    const error: unknown = await checkinService
      .scan({ token: scanTokenValue, eventId: eventDto.id })
      .catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 409,
      body: { statusCode: EnumCheckinStatusCodeError.wrongEvent },
    })
  })

  it('stops a scan when its signal aborts', async () => {
    server.use(
      http.post(`${apiUrl}/v1/staff/checkin/scan`, async () => {
        await delay('infinite')
        return HttpResponse.json({ data: checkedInDto })
      }),
    )
    const controller = new AbortController()

    const pending = checkinService.scan(
      { token: scanTokenValue, eventId: eventDto.id },
      controller.signal,
    )
    controller.abort()

    await expect(pending).rejects.toMatchObject({ status: 0 })
  })

  it('lists the attendance of one event, paged', async () => {
    let url: URL | undefined
    server.use(
      http.get(`${apiUrl}/v1/staff/checkin/list`, ({ request }) => {
        url = new URL(request.url)
        return HttpResponse.json({
          data: [arrivedAttendanceDto],
          total: 1,
          page: 2,
          pageSize: 20,
        })
      }),
    )

    await expect(
      checkinService.list({ eventId: eventDto.id, page: 2, pageSize: 20 }),
    ).resolves.toMatchObject({ data: [arrivedAttendanceDto], total: 1 })
    expect(url?.searchParams.get('eventId')).toBe(eventDto.id)
    expect(url?.searchParams.get('page')).toBe('2')
    expect(url?.searchParams.get('pageSize')).toBe('20')
  })

  it('reissues the code of one event person', async () => {
    let path: string | undefined
    server.use(
      http.post(
        `${apiUrl}/v1/staff/checkin/reissue/:eventPersonId`,
        ({ request }) => {
          path = new URL(request.url).pathname
          return HttpResponse.json({ data: reissueDto }, { status: 201 })
        },
      ),
    )

    await expect(
      checkinService.reissue(arrivedAttendanceDto.eventPersonId),
    ).resolves.toEqual(reissueDto)
    expect(path).toBe(
      `/v1/staff/checkin/reissue/${arrivedAttendanceDto.eventPersonId}`,
    )
  })
})
