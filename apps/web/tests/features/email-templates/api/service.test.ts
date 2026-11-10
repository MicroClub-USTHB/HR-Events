// @vitest-environment node
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { emailTemplatesService } from '@/features/email-templates/api/service'
import { ApiError } from '@/shared/types'
import {
  acceptedOverrideDto,
  apiUrl,
  defaultTemplateDtos,
  eventDto,
} from '../../../mocks/handlers'
import { server } from '../../../mocks/server'

describe('emailTemplatesService', () => {
  it('lists the defaults without an event, and adds its overrides with one', async () => {
    await expect(emailTemplatesService.list(null)).resolves.toEqual(
      defaultTemplateDtos,
    )
    await expect(emailTemplatesService.list(eventDto.id)).resolves.toEqual([
      ...defaultTemplateDtos,
      acceptedOverrideDto,
    ])
  })

  it('sends no eventId for the defaults', async () => {
    let url: URL | undefined
    server.use(
      http.get(`${apiUrl}/v1/staff/email-template/list`, ({ request }) => {
        url = new URL(request.url)
        return HttpResponse.json({ data: [] })
      }),
    )
    await emailTemplatesService.list(null)
    expect(url?.search).toBe('')
  })

  it('creates, updates and deletes, unwrapping the envelope', async () => {
    const created = await emailTemplatesService.create({
      eventId: eventDto.id,
      personTypeId: null,
      kind: 'rejected',
      subject: 'Sorry',
      body: 'Hi {{name}}',
    })
    expect(created).toMatchObject({
      eventId: eventDto.id,
      kind: 'rejected',
      subject: 'Sorry',
    })

    const updated = await emailTemplatesService.update(acceptedOverrideDto.id, {
      subject: 'New',
      body: 'Text',
    })
    expect(updated).toMatchObject({
      id: acceptedOverrideDto.id,
      subject: 'New',
    })

    await expect(
      emailTemplatesService.remove(acceptedOverrideDto.id),
    ).resolves.toMatchObject({ id: acceptedOverrideDto.id })
  })

  it('previews through the API', async () => {
    await expect(
      emailTemplatesService.preview({
        kind: 'accepted',
        subject: 'Hi {{name}}',
        body: 'a\nb',
      }),
    ).resolves.toEqual({ subject: 'Hi Sample Person', body: 'a<br>\nb' })
  })

  it('rejects with an ApiError carrying the body', async () => {
    server.use(
      http.post(`${apiUrl}/v1/staff/email-template/create`, () =>
        HttpResponse.json({ statusCode: 51802 }, { status: 409 }),
      ),
    )
    const failure = await emailTemplatesService
      .create({ kind: 'accepted', subject: 's', body: 'b' })
      .catch((error: unknown) => error)
    expect(failure).toBeInstanceOf(ApiError)
    expect(failure).toMatchObject({ status: 409, body: { statusCode: 51802 } })
  })
})
