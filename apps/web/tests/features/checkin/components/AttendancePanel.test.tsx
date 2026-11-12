import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import type { EventPermission } from '@hr-event/contracts'
import { describe, expect, it } from 'vitest'
import { AttendancePanel } from '@/features/checkin/components/AttendancePanel'
import { apiUrl, corsHeaders, eventDto } from '../../../mocks/handlers'
import {
  attendanceHandler,
  reissueDto,
  reissueHandler,
  waitingAttendanceDto,
} from '../../../mocks/checkin'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const renderPanel = (permissions: EventPermission[] = ['events.create']) =>
  renderWithRouter(
    <AttendancePanel
      eventId={eventDto.id}
      filters={{ page: 1, pageSize: 20 }}
      onPageChange={() => {}}
    />,
    { permissions },
  )

describe('AttendancePanel', () => {
  it('lists who arrived and who has not', async () => {
    server.use(attendanceHandler())
    await renderPanel()

    expect(await screen.findByText('Sara B.')).toBeVisible()
    const waiting = screen.getByText('Yacine M.').closest('tr')
    expect(waiting).not.toBeNull()
    expect(
      within(waiting as HTMLElement).getByText('Not arrived'),
    ).toBeVisible()
    expect(within(waiting as HTMLElement).getByText('Staff')).toBeVisible()
    expect(screen.getByText('5 Dec 2026, 09:41')).toBeVisible()
    expect(screen.getByText(/2 codes/)).toBeVisible()
  })

  it('shows the empty state when nobody has a code yet', async () => {
    server.use(attendanceHandler([]))
    await renderPanel()

    expect(await screen.findByText('No codes yet')).toBeVisible()
  })

  it('shows an error with a retry when the list fails', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/checkin/list`, () =>
        HttpResponse.json(
          { statusCode: 500, message: 'Boom' },
          { status: 500, headers: corsHeaders },
        ),
      ),
    )
    await renderPanel()

    expect(
      await screen.findByText('The attendance could not be loaded'),
    ).toBeVisible()
    server.use(attendanceHandler())
    await userEvent.setup().click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('Sara B.')).toBeVisible()
  })

  it('reissues a code after a confirmation and shows the new one', async () => {
    server.use(attendanceHandler(), reissueHandler())
    await renderPanel()
    const user = userEvent.setup()

    await user.click(
      await screen.findByRole('button', {
        name: 'Reissue the code of Yacine M.',
      }),
    )
    const confirm = await screen.findByRole('alertdialog')
    expect(
      within(confirm).getByText(
        'Their current QR code stops working at once. Their arrival, if any, is kept.',
      ),
    ).toBeVisible()
    await user.click(
      within(confirm).getByRole('button', { name: 'Reissue code' }),
    )

    const dialog = await screen.findByRole('dialog', {
      name: `New code for ${waitingAttendanceDto.person.name}`,
    })
    expect(
      within(dialog).getByRole('img', {
        name: 'Check-in QR code of Yacine M.',
      }),
    ).toHaveAttribute('src', reissueDto.qr)
    // The raw token is never shown.
    expect(dialog).not.toHaveTextContent(reissueDto.token)

    await user.click(within(dialog).getByRole('button', { name: 'Done' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('keeps the confirmation open with the reason when a reissue fails', async () => {
    server.use(
      attendanceHandler(),
      http.post(`${apiUrl}/v1/staff/checkin/reissue/:eventPersonId`, () =>
        HttpResponse.json(
          { statusCode: 51600, message: 'Not found' },
          { status: 404, headers: corsHeaders },
        ),
      ),
    )
    await renderPanel()
    const user = userEvent.setup()

    await user.click(
      await screen.findByRole('button', {
        name: 'Reissue the code of Sara B.',
      }),
    )
    const confirm = await screen.findByRole('alertdialog')
    await user.click(
      within(confirm).getByRole('button', { name: 'Reissue code' }),
    )

    expect(
      await within(confirm).findByText(
        'This person has no active code to replace.',
      ),
    ).toBeVisible()
  })

  it('shows no reissue without events.create', async () => {
    server.use(attendanceHandler())
    await renderPanel(['events.checkin'])

    await screen.findByText('Sara B.')
    expect(
      screen.queryByRole('button', { name: /Reissue the code/ }),
    ).not.toBeInTheDocument()
  })
})
