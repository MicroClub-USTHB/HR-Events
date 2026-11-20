import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { EnumCheckinStatusCodeError } from '@hr-event/contracts'
import type { EventPermission } from '@hr-event/contracts'
import { describe, expect, it } from 'vitest'
import { PersonCheckinCode } from '@/features/checkin'
import { apiUrl, corsHeaders } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const eventPersonId = '2d2d0d8a-0a2a-4c75-8c65-4c7a5a4f1a33'
const codeUrl = `${apiUrl}/v1/staff/checkin/code/${eventPersonId}`
const qr = 'data:image/png;base64,iVBORw0KGgo='
const token = 'kJx8-_abcdefghijklmnopqrstuvwxyz0123456789AB'

async function renderCode(permissions: EventPermission[] = ['events.create']) {
  await renderWithRouter(<PersonCheckinCode eventPersonId={eventPersonId} />, {
    permissions,
  })
}

describe('PersonCheckinCode', () => {
  it('shows the active code, its text and when it was issued', async () => {
    server.use(
      http.get(codeUrl, () =>
        HttpResponse.json(
          { data: { token, issuedAt: '2026-12-02T09:00:00.000Z', qr } },
          { headers: corsHeaders },
        ),
      ),
    )
    await renderCode()

    const image = await screen.findByRole('img', {
      name: 'Check-in QR code of this person',
    })
    expect(image).toHaveAttribute('src', qr)
    // The text is what the check-in page's "Type the code instead" field takes.
    expect(screen.getByText(token)).toBeVisible()
    // 09:00 UTC is 10:00 in Algiers.
    expect(screen.getByText('Issued 2 Dec 2026, 10:00')).toBeVisible()
  })

  it('copies the code text', async () => {
    server.use(
      http.get(codeUrl, () =>
        HttpResponse.json(
          { data: { token, issuedAt: '2026-12-02T09:00:00.000Z', qr } },
          { headers: corsHeaders },
        ),
      ),
    )
    const user = userEvent.setup()
    await renderCode()

    await user.click(
      await screen.findByRole('button', { name: 'Copy the check-in code' }),
    )

    await expect(navigator.clipboard.readText()).resolves.toBe(token)
  })

  it('says there is no code yet when the person holds none', async () => {
    server.use(
      http.get(codeUrl, () =>
        HttpResponse.json(
          { statusCode: EnumCheckinStatusCodeError.notFound },
          { status: 404, headers: corsHeaders },
        ),
      ),
    )
    await renderCode()

    expect(
      await screen.findByText(
        'No code yet: one is issued when the person is accepted',
      ),
    ).toBeVisible()
  })

  it('renders nothing and asks for nothing without events.create', async () => {
    let asked = false
    server.use(
      http.get(codeUrl, () => {
        asked = true
        return HttpResponse.json({}, { status: 403, headers: corsHeaders })
      }),
    )
    await renderCode(['events.checkin'])

    expect(screen.queryByText('Check-in code')).toBeNull()
    expect(asked).toBe(false)
  })

  it('never renders an image that is not a PNG data URL', async () => {
    server.use(
      http.get(codeUrl, () =>
        HttpResponse.json(
          {
            data: {
              token,
              issuedAt: '2026-12-02T09:00:00.000Z',
              qr: 'https://example.com/qr.png',
            },
          },
          { headers: corsHeaders },
        ),
      ),
    )
    await renderCode()

    expect(
      await screen.findByText(
        'The code exists, but its image could not be shown',
      ),
    ).toBeVisible()
    expect(screen.queryByRole('img')).toBeNull()
  })
})
