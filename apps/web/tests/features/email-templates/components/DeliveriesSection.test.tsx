import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import type {
  EmailDeliveryDto,
  EmailResendFailedRequest,
} from '@hr-event/contracts'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { DeliveryFilters } from '@/features/email-templates'
import { DELIVERY_POLL_MS } from '@/features/email-templates/api/queries'
import { DeliveriesSection } from '@/features/email-templates/components/DeliveriesSection'
import {
  deliveriesHandler,
  failedDeliveryDto,
  pendingDeliveryDto,
  resendFailedHandler,
  resendHandler,
  sendError,
  sentDeliveryDto,
} from '../../../mocks/email-sends'
import { apiUrl, corsHeaders, eventDto } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

// The route keeps the filters in the URL; here the harness keeps them in state.
function Harness() {
  const [filters, setFilters] = useState<DeliveryFilters>({
    kind: 'accepted',
    page: 1,
  })
  return (
    <DeliveriesSection
      eventId={eventDto.id}
      filters={filters}
      onFiltersChange={setFilters}
    />
  )
}

async function renderSection(rows: () => EmailDeliveryDto[]) {
  const listRequests: URL[] = []
  server.use(deliveriesHandler(rows, (url) => listRequests.push(url)))
  await renderWithRouter(<Harness />, { permissions: ['events.email.send'] })
  return { listRequests }
}

async function pick(label: string, option: string) {
  await userEvent.click(screen.getByRole('combobox', { name: label }))
  await userEvent.click(await screen.findByRole('option', { name: option }))
}

const rowOf = (name: string) =>
  screen.getByRole('cell', { name: new RegExp(name) }).closest('tr')

describe('DeliveriesSection', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('lists each recipient with the email, status, attempts, error and send time', async () => {
    await renderSection(() => [sentDeliveryDto, failedDeliveryDto])

    const table = await screen.findByRole('table')
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toEqual([
      'Recipient',
      'Email',
      'Status',
      'Attempts',
      'Error',
      'Sent',
      'Actions',
    ])

    const sent = rowOf('Amina K.')
    expect(sent).toHaveTextContent('amina@example.com')
    expect(sent).toHaveTextContent('Acceptance')
    expect(sent).toHaveTextContent('Sent')
    expect(sent).toHaveTextContent('1 Dec 2026, 10:30')

    const failed = rowOf('Yanis B.')
    expect(failed).toHaveTextContent('Failed')
    expect(failed).toHaveTextContent('5')
    expect(failed).toHaveTextContent('The email provider refused the message')
    // Only a failure can be resent.
    expect(
      within(sent as HTMLElement).queryByRole('button', { name: /Resend/ }),
    ).not.toBeInTheDocument()
    expect(
      within(failed as HTMLElement).getByRole('button', {
        name: 'Resend to Yanis B.',
      }),
    ).toBeVisible()
  })

  it('filters by status through the API and goes back to every status', async () => {
    const { listRequests } = await renderSection(() => [
      sentDeliveryDto,
      failedDeliveryDto,
    ])
    await screen.findByRole('table')

    await pick('Status', 'Failed')

    await waitFor(() =>
      expect(screen.queryByText('Amina K.')).not.toBeInTheDocument(),
    )
    expect(screen.getByText('Yanis B.')).toBeVisible()
    const pageRequests = listRequests.filter(
      (url) => url.searchParams.get('pageSize') === '20',
    )
    expect(pageRequests.at(-1)?.searchParams.get('status')).toBe('failed')
    expect(pageRequests.at(-1)?.searchParams.get('kind')).toBe('accepted')
  })

  it('says when no email has that status, and offers every status again', async () => {
    await renderSection(() => [sentDeliveryDto])
    await screen.findByRole('table')

    await pick('Status', 'Failed')

    expect(await screen.findByText('No failed acceptance email')).toBeVisible()
    await userEvent.click(
      screen.getByRole('button', { name: 'Show every status' }),
    )
    expect(await screen.findByText('Amina K.')).toBeVisible()
  })

  it('says nobody is waiting when nothing was sent', async () => {
    await renderSection(() => [])
    expect(
      await screen.findByText('Nobody is waiting for this email'),
    ).toBeVisible()
  })

  it('shows a loading state while the list is read', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/email/list`, async () => {
        await delay('infinite')
        return HttpResponse.json({})
      }),
    )
    await renderWithRouter(<Harness />, { permissions: ['events.email.send'] })
    expect(
      screen.getByRole('status', { name: 'Loading the deliveries' }),
    ).toHaveAttribute('aria-busy', 'true')
  })

  it('shows the error and retries', async () => {
    let failing = true
    server.use(
      http.get(`${apiUrl}/v1/staff/email/list`, ({ request }) => {
        if (failing) {
          return sendError(500)
        }
        const pageSize = new URL(request.url).searchParams.get('pageSize')
        return HttpResponse.json(
          {
            data: [sentDeliveryDto],
            total: 1,
            page: 1,
            pageSize: Number(pageSize),
          },
          { headers: corsHeaders },
        )
      }),
    )
    await renderWithRouter(<Harness />, { permissions: ['events.email.send'] })

    expect(
      await screen.findByText('The deliveries could not be loaded'),
    ).toBeVisible()
    failing = false
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('Amina K.')).toBeVisible()
  })

  it('says when the progress could not be loaded, and retries it', async () => {
    let failing = true
    server.use(
      http.get(`${apiUrl}/v1/staff/email/list`, ({ request }) => {
        const pageSize = new URL(request.url).searchParams.get('pageSize')
        // The counts are one-row pages; only they fail.
        if (failing && pageSize === '1') {
          return sendError(500)
        }
        return HttpResponse.json(
          {
            data: [failedDeliveryDto],
            total: 1,
            page: 1,
            pageSize: Number(pageSize),
          },
          { headers: corsHeaders },
        )
      }),
    )
    await renderWithRouter(<Harness />, { permissions: ['events.email.send'] })

    expect(
      await screen.findByText('The delivery progress could not be loaded'),
    ).toBeVisible()
    expect(screen.getByText('Yanis B.')).toBeVisible()

    failing = false
    await userEvent.click(screen.getByRole('button', { name: 'Refresh' }))
    expect(
      await screen.findByRole('button', { name: 'Resend 1 failed email' }),
    ).toBeVisible()
    expect(
      screen.queryByText('The delivery progress could not be loaded'),
    ).not.toBeInTheDocument()
  })

  it('says the permission is missing when the API refuses the list (403)', async () => {
    server.use(http.get(`${apiUrl}/v1/staff/email/list`, () => sendError(403)))
    await renderWithRouter(<Harness />, { permissions: ['events.email.send'] })
    expect(
      await screen.findByText('You do not have permission to send emails.'),
    ).toBeVisible()
  })

  it('resends one failed email', async () => {
    let resent: string | undefined
    let rows = [sentDeliveryDto, failedDeliveryDto]
    server.use(
      resendHandler((id) => {
        resent = id
        rows = [
          sentDeliveryDto,
          { ...failedDeliveryDto, status: 'pending', attempts: 0 },
        ]
      }),
    )
    await renderSection(() => rows)
    await screen.findByRole('table')

    await userEvent.click(
      screen.getByRole('button', { name: 'Resend to Yanis B.' }),
    )

    expect(
      await screen.findByText('The email to Yanis B. is queued again.'),
    ).toBeVisible()
    expect(resent).toBe(failedDeliveryDto.id)
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Resend to Yanis B.' }),
      ).not.toBeInTheDocument(),
    )
  })

  it('summarises a partial failure and resends every failure of the kind', async () => {
    let body: EmailResendFailedRequest | undefined
    server.use(
      resendFailedHandler((input) => {
        body = input
      }),
    )
    await renderSection(() => [sentDeliveryDto, failedDeliveryDto])

    expect(
      await screen.findByText('Partly sent: 1 of 2 went out and 1 failed.'),
    ).toBeVisible()
    expect(screen.getByText('1 email failed after every attempt')).toBeVisible()

    await userEvent.click(
      screen.getByRole('button', { name: 'Resend 1 failed email' }),
    )

    expect(
      await screen.findByText('1 failed email queued again.'),
    ).toBeVisible()
    expect(body).toEqual({ eventId: eventDto.id, kind: 'accepted' })
  })

  it('shows the progress and refreshes by itself until every email is done', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    let rows = [sentDeliveryDto, pendingDeliveryDto]
    const { listRequests } = await renderSection(() => rows)

    expect(
      await screen.findByText(/Sending: 1 of 2 done \(1 sent, 0 failed\)/),
    ).toBeVisible()
    expect(
      screen.getByRole('progressbar', {
        name: 'Sending the acceptance emails',
      }),
    ).toHaveAttribute('aria-valuenow', '1')
    expect(rowOf('Sara B.')).toHaveTextContent('Pending')

    rows = [sentDeliveryDto, { ...pendingDeliveryDto, status: 'sent' }]
    await act(() => vi.advanceTimersByTimeAsync(DELIVERY_POLL_MS))

    expect(
      await screen.findByText('All 2 acceptance emails sent.'),
    ).toBeVisible()
    await waitFor(() => expect(rowOf('Sara B.')).toHaveTextContent('Sent'))

    // Nothing is on its way any more: polling stops.
    const settled = listRequests.length
    await act(() => vi.advanceTimersByTimeAsync(DELIVERY_POLL_MS * 3))
    expect(listRequests.length).toBe(settled)
  })

  it('pages through a long list', async () => {
    const many = Array.from({ length: 25 }, (_, index) => ({
      ...sentDeliveryDto,
      id: `9c1d2e3f-0000-4000-8000-${String(index).padStart(12, '0')}`,
      recipientName: `Person ${index + 1}`,
    }))
    await renderSection(() => many)

    expect(await screen.findByText('Person 1')).toBeVisible()
    const pager = screen.getByRole('navigation', { name: 'Deliveries pages' })
    expect(pager).toHaveTextContent('Page 1 of 2 · 25 deliveries')

    await userEvent.click(within(pager).getByRole('button', { name: 'Next' }))
    expect(await screen.findByText('Person 21')).toBeVisible()
  })
})
