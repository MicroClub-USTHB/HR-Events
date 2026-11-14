// @vitest-environment node
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { publicFormsService } from '@/features/public-form/api/service'
import { apiUrl } from '../../../mocks/handlers'
import { publicFormDto } from '../../../mocks/public-form'
import { server } from '../../../mocks/server'

describe('publicFormsService', () => {
  it('reads the definition by its slug', async () => {
    server.use(
      http.get(`${apiUrl}/v1/public/form/get/hackathon-2026`, () =>
        HttpResponse.json({ data: publicFormDto }),
      ),
    )

    await expect(publicFormsService.get('hackathon-2026')).resolves.toEqual(
      publicFormDto,
    )
  })

  it('posts the answers to the slug and unwraps the receipt', async () => {
    let seenBody: unknown
    let seenUrl = ''
    server.use(
      http.post(
        `${apiUrl}/v1/public/submission/submit/hackathon-2026`,
        async ({ request }) => {
          seenUrl = request.url
          seenBody = await request.json()
          return HttpResponse.json(
            { data: { received: true } },
            { status: 202 },
          )
        },
      ),
    )

    const receipt = await publicFormsService.submit('hackathon-2026', {
      answers: { name: 'Sara B.' },
    })

    expect(receipt).toEqual({ received: true })
    expect(seenBody).toEqual({ answers: { name: 'Sara B.' } })
    expect(seenUrl).toBe(`${apiUrl}/v1/public/submission/submit/hackathon-2026`)
  })
})
