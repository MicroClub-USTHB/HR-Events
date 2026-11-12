import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { EventPersonStageHistory } from '@/features/workflows'
import { apiUrl, corsHeaders, eventDto } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'
import { answerWorkflows, transitionDtos } from '../fixtures'

const eventPersonId = 'c1000000-0000-4000-8000-000000000001'

async function renderHistory() {
  await renderWithRouter(
    <EventPersonStageHistory
      eventId={eventDto.id}
      eventPersonId={eventPersonId}
    />,
  )
}

describe('EventPersonStageHistory', () => {
  it('names each move by its stages, with who made it and why', async () => {
    answerWorkflows()
    server.use(
      http.get(`${apiUrl}/v1/staff/workflow/history/${eventPersonId}`, () =>
        HttpResponse.json({ data: transitionDtos }, { headers: corsHeaders }),
      ),
    )
    await renderHistory()

    expect(await screen.findByText('Entered “Registered”')).toBeVisible()
    expect(screen.getByText('“Registered” → “Screening”')).toBeVisible()
    expect(screen.getByText('Reason: Complete application')).toBeVisible()
    expect(screen.getByText(/by 123456789012345678/)).toBeVisible()
  })

  it('says when nothing was recorded', async () => {
    answerWorkflows()
    server.use(
      http.get(`${apiUrl}/v1/staff/workflow/history/${eventPersonId}`, () =>
        HttpResponse.json({ data: [] }, { headers: corsHeaders }),
      ),
    )
    await renderHistory()

    expect(
      await screen.findByText('No stage moves recorded yet.'),
    ).toBeVisible()
  })

  it('shows an error with a retry', async () => {
    answerWorkflows()
    let calls = 0
    server.use(
      http.get(`${apiUrl}/v1/staff/workflow/history/${eventPersonId}`, () => {
        calls++
        return calls === 1
          ? HttpResponse.json({}, { status: 500, headers: corsHeaders })
          : HttpResponse.json({ data: [] }, { headers: corsHeaders })
      }),
    )
    await renderHistory()

    expect(
      await screen.findByText('The stage history could not be loaded'),
    ).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(
      await screen.findByText('No stage moves recorded yet.'),
    ).toBeVisible()
  })
})
