import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { ReviewPanel } from '@/features/review/components/ReviewPanel'
import { apiUrl, corsHeaders } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import {
  mockPersonDto1,
  mockPersonDto2,
  mockReviewDecisionDto,
  mockWorkflow,
} from '../../../mocks/review'
import { server } from '../../../mocks/server'

describe('ReviewPanel', () => {
  it('waits for the workflows instead of saying there are none', async () => {
    await renderWithRouter(<ReviewPanel eventId="event-1" workflowsLoading />, {
      permissions: ['events.review'],
    })

    expect(
      screen.queryByText('No workflows configured'),
    ).not.toBeInTheDocument()
  })

  it('hides the history from a member who may only add people', async () => {
    await renderWithRouter(
      <ReviewPanel eventId="event-1" workflows={[mockWorkflow]} />,
      { permissions: ['events.create'] },
    )

    expect(
      await screen.findByRole('tab', { name: /Queue/ }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('tab', { name: 'History' }),
    ).not.toBeInTheDocument()
  })

  it('renders empty queue state when no candidates are waiting', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/person/list`, () =>
        HttpResponse.json(
          { data: [], total: 0, page: 1, pageSize: 20 },
          { headers: corsHeaders },
        ),
      ),
    )

    await renderWithRouter(
      <ReviewPanel eventId="event-1" workflows={[mockWorkflow]} />,
      { permissions: ['events.review'] },
    )

    expect(
      await screen.findByText('Nothing waiting for review'),
    ).toBeInTheDocument()
  })

  it('hides decision controls for a volunteer without events.review permission', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/person/list`, () =>
        HttpResponse.json(
          {
            data: [mockPersonDto1],
            total: 1,
            page: 1,
            pageSize: 20,
          },
          { headers: corsHeaders },
        ),
      ),
    )

    // User only has responses.read, lacks events.review and events.create
    await renderWithRouter(
      <ReviewPanel eventId="event-1" workflows={[mockWorkflow]} />,
      { permissions: ['events.responses.read'] },
    )

    expect(await screen.findByText('Samira Belkacem')).toBeInTheDocument()

    // Decision controls must be hidden
    expect(
      screen.queryByRole('button', { name: 'Review' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('checkbox', { name: /Select/ }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Add person directly' }),
    ).not.toBeInTheDocument()
  })

  it('shows review buttons and enables bulk selection for a reviewer with events.review', async () => {
    const user = userEvent.setup()

    server.use(
      http.get(`${apiUrl}/v1/staff/person/list`, () =>
        HttpResponse.json(
          {
            data: [mockPersonDto1, mockPersonDto2],
            total: 2,
            page: 1,
            pageSize: 20,
          },
          { headers: corsHeaders },
        ),
      ),
    )

    await renderWithRouter(
      <ReviewPanel eventId="event-1" workflows={[mockWorkflow]} />,
      { permissions: ['events.review'] },
    )

    // Candidates displayed
    expect(await screen.findByText('Samira Belkacem')).toBeInTheDocument()
    expect(screen.getByText('Karim Ziani')).toBeInTheDocument()

    // Single review buttons visible
    const reviewButtons = screen.getAllByRole('button', { name: 'Review' })
    expect(reviewButtons).toHaveLength(2)

    // Checkbox for selection
    const checkbox1 = screen.getByRole('checkbox', {
      name: 'Select Samira Belkacem',
    })
    await user.click(checkbox1)

    // Bulk toolbar appears
    expect(screen.getByText('1 candidate selected')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Decide selected (1)' }),
    ).toBeInTheDocument()
  })

  it('shows Add person directly button only when member has events.create', async () => {
    await renderWithRouter(
      <ReviewPanel eventId="event-1" workflows={[mockWorkflow]} />,
      { permissions: ['events.review', 'events.create'] },
    )

    expect(
      screen.getByRole('button', { name: 'Add person directly' }),
    ).toBeInTheDocument()
  })

  it('switches to history sub-tab and renders past decisions', async () => {
    const user = userEvent.setup()

    server.use(
      http.get(`${apiUrl}/v1/staff/review/list`, () =>
        HttpResponse.json(
          {
            data: [mockReviewDecisionDto],
            total: 1,
            page: 1,
            pageSize: 20,
          },
          { headers: corsHeaders },
        ),
      ),
    )

    await renderWithRouter(
      <ReviewPanel eventId="event-1" workflows={[mockWorkflow]} />,
      { permissions: ['events.review'] },
    )

    const historyTab = screen.getByRole('tab', { name: /History/i })
    await user.click(historyTab)

    expect(
      await screen.findByText('Approved for developer track'),
    ).toBeInTheDocument()
    expect(screen.getByText('Accepted')).toBeInTheDocument()
  })
})
