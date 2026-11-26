// @vitest-environment node
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import {
  emailSendsService,
  emailTemplatesService,
} from '@/features/email-templates/api/service'
import { ApiError } from '@/shared/types'
import {
  deliveriesHandler,
  failedDeliveryDto,
  participantsWorkflow,
  previewHandler,
  resendFailedHandler,
  resendHandler,
  sendError,
  sendHandler,
  sendPreviewDto,
  sendResultDto,
  sentDeliveryDto,
} from '../../../mocks/email-sends'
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

describe('emailSendsService', () => {
  const target = {
    eventId: eventDto.id,
    workflowId: participantsWorkflow.id,
    kind: 'accepted' as const,
  }

  it('previews and sends, unwrapping the envelope', async () => {
    let sent: unknown
    server.use(
      previewHandler(),
      sendHandler((body) => {
        sent = body
      }),
    )
    await expect(emailSendsService.preview(target)).resolves.toEqual(
      sendPreviewDto,
    )
    await expect(emailSendsService.send(target)).resolves.toEqual(sendResultDto)
    expect(sent).toEqual(target)
  })

  it('lists one page with the filters as query parameters, leaving out an unset status', async () => {
    const urls: URL[] = []
    server.use(
      deliveriesHandler(
        () => [sentDeliveryDto, failedDeliveryDto],
        (url) => urls.push(url),
      ),
    )
    await expect(
      emailSendsService.list({
        eventId: eventDto.id,
        kind: 'accepted',
        status: 'failed',
        page: 1,
        pageSize: 20,
      }),
    ).resolves.toEqual({
      data: [failedDeliveryDto],
      total: 1,
      page: 1,
      pageSize: 20,
    })
    await emailSendsService.list({
      eventId: eventDto.id,
      kind: 'accepted',
      page: 2,
      pageSize: 20,
    })
    expect(Object.fromEntries(urls[0]?.searchParams ?? [])).toEqual({
      eventId: eventDto.id,
      kind: 'accepted',
      status: 'failed',
      page: '1',
      pageSize: '20',
    })
    expect(urls[1]?.searchParams.has('status')).toBe(false)
  })

  it('resends one failure, then every failure of a kind', async () => {
    let resentId: string | undefined
    let body: unknown
    server.use(
      resendHandler((id) => {
        resentId = id
      }),
      resendFailedHandler((input) => {
        body = input
      }),
    )
    await expect(
      emailSendsService.resend(failedDeliveryDto.id),
    ).resolves.toMatchObject({ id: failedDeliveryDto.id, status: 'pending' })
    expect(resentId).toBe(failedDeliveryDto.id)
    await expect(
      emailSendsService.resendFailed({
        eventId: eventDto.id,
        kind: 'rejected',
      }),
    ).resolves.toEqual({ resent: 1, skipped: 1 })
    expect(body).toEqual({ eventId: eventDto.id, kind: 'rejected' })
  })

  it('rejects with an ApiError carrying the status code', async () => {
    server.use(
      http.post(`${apiUrl}/v1/staff/email/send`, () => sendError(409, 51803)),
    )
    const failure = await emailSendsService
      .send(target)
      .catch((error: unknown) => error)
    expect(failure).toBeInstanceOf(ApiError)
    expect(failure).toMatchObject({ status: 409, body: { statusCode: 51803 } })
  })
})
