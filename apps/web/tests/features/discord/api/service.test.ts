// @vitest-environment node
import { http, HttpResponse } from 'msw'
import type { DiscordLayoutDto } from '@hr-event/contracts'
import { describe, expect, it } from 'vitest'
import { discordService } from '@/features/discord/api/service'
import { ApiError } from '@/shared/types'
import {
  apiUrl,
  discordDto,
  discordLayoutDto,
  eventDto,
  provisionedDiscordDto,
} from '../../../mocks/handlers'
import { server } from '../../../mocks/server'

const eventId = eventDto.id

describe('discordService', () => {
  it('answers null for an event with no Discord', async () => {
    await expect(discordService.get(eventId)).resolves.toBeNull()
  })

  it('reads the Discord of an event', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/discord/get/${eventId}`, () =>
        HttpResponse.json({ data: discordDto }),
      ),
    )
    await expect(discordService.get(eventId)).resolves.toEqual(discordDto)
  })

  it('links a server with a PUT and unwraps the answer', async () => {
    let body: unknown
    server.use(
      http.put(
        `${apiUrl}/v1/staff/discord/link/${eventId}`,
        async ({ request }) => {
          body = await request.json()
          return HttpResponse.json({ data: discordDto })
        },
      ),
    )
    const input = { guildId: '900000000000000001', inviteUrl: null }
    await expect(discordService.link(eventId, input)).resolves.toEqual(
      discordDto,
    )
    expect(body).toEqual(input)
  })

  it('unlinks with a DELETE', async () => {
    let called = false
    server.use(
      http.delete(`${apiUrl}/v1/staff/discord/unlink/${eventId}`, () => {
        called = true
        return HttpResponse.json({ data: discordDto })
      }),
    )
    await discordService.unlink(eventId)
    expect(called).toBe(true)
  })

  it('provisions from a template', async () => {
    let body: unknown
    server.use(
      http.post(
        `${apiUrl}/v1/staff/discord/provision/${eventId}`,
        async ({ request }) => {
          body = await request.json()
          return HttpResponse.json({ data: provisionedDiscordDto })
        },
      ),
    )
    await expect(
      discordService.provision(eventId, {
        layoutTemplateId: discordLayoutDto.id,
      }),
    ).resolves.toEqual(provisionedDiscordDto)
    expect(body).toEqual({ layoutTemplateId: discordLayoutDto.id })
  })

  it('rejects with an ApiError carrying the body when MCID cannot do it yet', async () => {
    server.use(
      http.post(`${apiUrl}/v1/staff/discord/scheduled-event/${eventId}`, () =>
        HttpResponse.json({ statusCode: 51905 }, { status: 503 }),
      ),
    )
    const failure = discordService.createScheduledEvent(eventId)
    await expect(failure).rejects.toBeInstanceOf(ApiError)
    await expect(failure).rejects.toMatchObject({
      status: 503,
      body: { statusCode: 51905 },
    })
  })

  it('reads every page of the layout list', async () => {
    const pages: string[] = []
    const many = (count: number, prefix: string): DiscordLayoutDto[] =>
      Array.from({ length: count }, (_, index) => ({
        ...discordLayoutDto,
        id: `${prefix}-${index}`,
      }))
    server.use(
      http.get(`${apiUrl}/v1/staff/discord-layout/list`, ({ request }) => {
        const params = new URL(request.url).searchParams
        const page = params.get('page') ?? ''
        pages.push(`${page}/${params.get('pageSize')}`)
        return HttpResponse.json({
          data: page === '1' ? many(100, 'a') : many(3, 'b'),
          total: 103,
          page: Number(page),
          pageSize: 100,
        })
      }),
    )
    await expect(discordService.listLayouts()).resolves.toHaveLength(103)
    expect(pages).toEqual(['1/100', '2/100'])
  })

  it('creates, updates and deletes a template', async () => {
    const calls: string[] = []
    server.use(
      http.post(
        `${apiUrl}/v1/staff/discord-layout/create`,
        async ({ request }) => {
          calls.push(`create ${JSON.stringify(await request.json())}`)
          return HttpResponse.json({ data: discordLayoutDto })
        },
      ),
      http.put(
        `${apiUrl}/v1/staff/discord-layout/update/${discordLayoutDto.id}`,
        () => {
          calls.push('update')
          return HttpResponse.json({ data: discordLayoutDto })
        },
      ),
      http.delete(
        `${apiUrl}/v1/staff/discord-layout/delete/${discordLayoutDto.id}`,
        () => {
          calls.push('delete')
          return HttpResponse.json({ data: discordLayoutDto })
        },
      ),
    )
    const input = {
      name: discordLayoutDto.name,
      definition: discordLayoutDto.definition,
    }
    await expect(discordService.createLayout(input)).resolves.toEqual(
      discordLayoutDto,
    )
    await discordService.updateLayout(discordLayoutDto.id, input)
    await discordService.deleteLayout(discordLayoutDto.id)
    expect(calls).toEqual([
      `create ${JSON.stringify(input)}`,
      'update',
      'delete',
    ])
  })
})
