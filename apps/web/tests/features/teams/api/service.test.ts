// @vitest-environment node
import { http, HttpResponse } from 'msw'
import type { TeamDto } from '@hr-event/contracts'
import { describe, expect, it } from 'vitest'
import { teamsService } from '@/features/teams/api/service'
import { ApiError } from '@/shared/types'
import {
  apiUrl,
  eventDto,
  secondTeamDto,
  teamDto,
} from '../../../mocks/handlers'
import { server } from '../../../mocks/server'

describe('teamsService', () => {
  it('lists the teams of one event', async () => {
    let url: URL | undefined
    server.use(
      http.get(`${apiUrl}/v1/staff/team/list`, ({ request }) => {
        url = new URL(request.url)
        return HttpResponse.json({
          data: [teamDto],
          total: 1,
          page: 1,
          pageSize: 100,
        })
      }),
    )

    await expect(teamsService.list(eventDto.id)).resolves.toEqual([teamDto])
    expect(Object.fromEntries(url?.searchParams ?? [])).toEqual({
      eventId: eventDto.id,
      page: '1',
      pageSize: '100',
    })
  })

  it('reads every page when an event has more than one', async () => {
    const pages: string[] = []
    const many = (count: number, prefix: string): TeamDto[] =>
      Array.from({ length: count }, (_, index) => ({
        ...teamDto,
        id: `${prefix}-${index}`,
      }))
    server.use(
      http.get(`${apiUrl}/v1/staff/team/list`, ({ request }) => {
        const page = new URL(request.url).searchParams.get('page') ?? ''
        pages.push(page)
        return HttpResponse.json({
          data: page === '1' ? many(100, 'a') : many(5, 'b'),
          total: 105,
          page: Number(page),
          pageSize: 100,
        })
      }),
    )

    await expect(teamsService.list(eventDto.id)).resolves.toHaveLength(105)
    expect(pages).toEqual(['1', '2'])
  })

  it('creates a team and unwraps it', async () => {
    let body: unknown
    server.use(
      http.post(`${apiUrl}/v1/staff/team/create`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ data: secondTeamDto }, { status: 201 })
      }),
    )
    const input = {
      eventId: eventDto.id,
      name: secondTeamDto.name,
      description: '',
    }

    await expect(teamsService.create(input)).resolves.toEqual(secondTeamDto)
    expect(body).toEqual(input)
  })

  it('updates a team by id with only the given fields', async () => {
    let body: unknown
    server.use(
      http.put(
        `${apiUrl}/v1/staff/team/update/${teamDto.id}`,
        async ({ request }) => {
          body = await request.json()
          return HttpResponse.json({
            data: { ...teamDto, name: 'Food' },
          })
        },
      ),
    )

    await expect(
      teamsService.update(teamDto.id, { name: 'Food' }),
    ).resolves.toMatchObject({ name: 'Food' })
    expect(body).toEqual({ name: 'Food' })
  })

  it('archives a team by id', async () => {
    await expect(teamsService.archive(teamDto.id)).resolves.toMatchObject({
      id: teamDto.id,
      archivedAt: '2026-11-03T10:00:00.000Z',
    })
  })

  it('approves a team by id', async () => {
    let approvedId: string | undefined
    server.use(
      http.post<{ id: string }>(
        `${apiUrl}/v1/staff/team/approve/:id`,
        ({ params }) => {
          approvedId = params.id
          return HttpResponse.json({
            data: { ...teamDto, approvedAt: '2026-11-03T10:00:00.000Z' },
          })
        },
      ),
    )

    await expect(teamsService.approve(teamDto.id)).resolves.toMatchObject({
      id: teamDto.id,
      approvedAt: '2026-11-03T10:00:00.000Z',
    })
    expect(approvedId).toBe(teamDto.id)
  })

  it('turns a refusal into an ApiError with the body', async () => {
    server.use(
      http.post(`${apiUrl}/v1/staff/team/create`, () =>
        HttpResponse.json({ statusCode: 51101 }, { status: 409 }),
      ),
    )

    const error: unknown = await teamsService
      .create({
        eventId: eventDto.id,
        name: 'Team Alpha',
        description: '',
      })
      .catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 409, body: { statusCode: 51101 } })
  })

  describe('comments', () => {
    const comment = {
      id: 'c1',
      teamId: teamDto.id,
      authorDiscordId: '123456789012345678',
      authorName: 'Sara B.',
      body: 'Two are first-years.',
      createdAt: '2026-11-27T10:00:00.000Z',
    }

    it('lists the comments of a team without the envelope', async () => {
      server.use(
        http.get(`${apiUrl}/v1/staff/team/comment/list/${teamDto.id}`, () =>
          HttpResponse.json({ data: [comment] }),
        ),
      )

      await expect(teamsService.listComments(teamDto.id)).resolves.toEqual([
        comment,
      ])
    })

    it('adds a comment with a POST of its body', async () => {
      let body: unknown
      server.use(
        http.post(
          `${apiUrl}/v1/staff/team/comment/create/${teamDto.id}`,
          async ({ request }) => {
            body = await request.json()
            return HttpResponse.json({ data: comment }, { status: 201 })
          },
        ),
      )

      await expect(
        teamsService.createComment(teamDto.id, 'Two are first-years.'),
      ).resolves.toEqual(comment)
      expect(body).toEqual({ body: 'Two are first-years.' })
    })

    it('deletes a comment with a DELETE to its id', async () => {
      let method: string | undefined
      server.use(
        http.delete(
          `${apiUrl}/v1/staff/team/comment/delete/c1`,
          ({ request }) => {
            method = request.method
            return HttpResponse.json({ data: comment })
          },
        ),
      )

      await teamsService.deleteComment('c1')

      expect(method).toBe('DELETE')
    })
  })
})
