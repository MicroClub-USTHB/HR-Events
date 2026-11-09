// @vitest-environment node
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { peopleService } from '@/features/people/api/service'
import { ApiError } from '@/shared/types'
import {
  apiUrl,
  eventDto,
  participantPersonDto,
  staffPersonDto,
  teamDto,
} from '../../../mocks/handlers'
import { server } from '../../../mocks/server'

describe('peopleService', () => {
  it('lists the event persons of one event with its filters', async () => {
    let url: URL | undefined
    server.use(
      http.get(`${apiUrl}/v1/staff/person/list`, ({ request }) => {
        url = new URL(request.url)
        return HttpResponse.json({
          data: [participantPersonDto],
          total: 1,
          page: 2,
          pageSize: 20,
        })
      }),
    )

    await expect(
      peopleService.list({
        eventId: eventDto.id,
        page: 2,
        pageSize: 20,
        search: 'amina',
        teamId: teamDto.id,
      }),
    ).resolves.toEqual({
      data: [participantPersonDto],
      total: 1,
      page: 2,
      pageSize: 20,
    })
    expect(Object.fromEntries(url?.searchParams ?? [])).toEqual({
      eventId: eventDto.id,
      page: '2',
      pageSize: '20',
      search: 'amina',
      teamId: teamDto.id,
    })
  })

  it('reads one event person', async () => {
    await expect(
      peopleService.get(staffPersonDto.eventPersonId),
    ).resolves.toEqual(staffPersonDto)
  })

  it('sends only the given fields on an update', async () => {
    let body: unknown
    server.use(
      http.put(
        `${apiUrl}/v1/staff/person/update/:id`,
        async ({ request, params }) => {
          body = await request.json()
          return HttpResponse.json({
            data: { ...participantPersonDto, eventPersonId: params.id },
          })
        },
      ),
    )

    await peopleService.update(participantPersonDto.eventPersonId, {
      name: 'Amina Kaci',
      phone: null,
    })
    expect(body).toEqual({ name: 'Amina Kaci', phone: null })
  })

  it('sends null to take an event person out of their team', async () => {
    let body: unknown
    server.use(
      http.put(
        `${apiUrl}/v1/staff/person/assign-team/:id`,
        async ({ request }) => {
          body = await request.json()
          return HttpResponse.json({
            data: { ...participantPersonDto, teamId: null },
          })
        },
      ),
    )

    await expect(
      peopleService.assignTeam(participantPersonDto.eventPersonId, {
        teamId: null,
      }),
    ).resolves.toMatchObject({ teamId: null })
    expect(body).toEqual({ teamId: null })
  })

  it('rejects with an ApiError carrying the error body', async () => {
    await expect(peopleService.get('missing')).rejects.toMatchObject({
      constructor: ApiError,
      status: 404,
      body: { statusCode: 51204 },
    })
  })
})
