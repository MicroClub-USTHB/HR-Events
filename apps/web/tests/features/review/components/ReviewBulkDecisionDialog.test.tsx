import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { toReviewQueueItem } from '@/features/review/api/mappers'
import { ReviewBulkDecisionDialog } from '@/features/review/components/ReviewBulkDecisionDialog'
import { apiUrl, corsHeaders } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import {
  mockDecideResponseDto,
  mockPersonDto1,
  mockPersonDto2,
  mockWorkflow,
} from '../../../mocks/review'
import { server } from '../../../mocks/server'

const person1 = toReviewQueueItem(mockPersonDto1)
const person2 = toReviewQueueItem(mockPersonDto2)
const selectedPeople = [person1, person2]

describe('ReviewBulkDecisionDialog', () => {
  it('renders bulk dialog with selected candidate count and names', async () => {
    await renderWithRouter(
      <ReviewBulkDecisionDialog
        open
        onOpenChange={vi.fn()}
        eventId={person1.eventId}
        selectedPeople={selectedPeople}
        workflow={mockWorkflow}
        onComplete={vi.fn()}
      />,
      { permissions: ['events.review'] },
    )

    expect(
      await screen.findByRole('heading', {
        name: 'Bulk review decisions (2)',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText(/Samira Belkacem, Karim Ziani/)).toBeInTheDocument()
  })

  it('blocks bulk rejection without a reason and shows inline error', async () => {
    const user = userEvent.setup()
    let apiCalled = false

    server.use(
      http.post(`${apiUrl}/v1/staff/review/decide-bulk`, () => {
        apiCalled = true
        return HttpResponse.json(
          { data: { results: [] } },
          { headers: corsHeaders },
        )
      }),
    )

    await renderWithRouter(
      <ReviewBulkDecisionDialog
        open
        onOpenChange={vi.fn()}
        eventId={person1.eventId}
        selectedPeople={selectedPeople}
        workflow={mockWorkflow}
        onComplete={vi.fn()}
      />,
      { permissions: ['events.review'] },
    )

    const rejectRadio = screen.getByLabelText(/Reject/i)
    await user.click(rejectRadio)

    const submitButton = screen.getByRole('button', {
      name: 'Apply to 2 people',
    })
    await user.click(submitButton)

    expect(
      await screen.findByText(
        'A reason is required when rejecting people in bulk.',
      ),
    ).toBeInTheDocument()
    expect(apiCalled).toBe(false)
  })

  it('posts decisions and displays the per-item results summary', async () => {
    const user = userEvent.setup()
    const onComplete = vi.fn()

    server.use(
      http.post(`${apiUrl}/v1/staff/review/decide-bulk`, () => {
        return HttpResponse.json(
          {
            data: {
              results: [
                { ok: true, decision: mockDecideResponseDto },
                {
                  ok: false,
                  error: {
                    module: 'review',
                    statusCode: 51700,
                    statusCodeKey: 'reasonRequired',
                    httpStatus: 400,
                    message: 'Missing reason',
                  },
                },
              ],
            },
          },
          { headers: corsHeaders },
        )
      }),
    )

    await renderWithRouter(
      <ReviewBulkDecisionDialog
        open
        onOpenChange={vi.fn()}
        eventId={person1.eventId}
        selectedPeople={selectedPeople}
        workflow={mockWorkflow}
        onComplete={onComplete}
      />,
      { permissions: ['events.review'] },
    )

    const submitButton = screen.getByRole('button', {
      name: 'Apply to 2 people',
    })
    await user.click(submitButton)

    // Results summary should appear
    expect(
      await screen.findByRole('heading', { name: 'Bulk decision results' }),
    ).toBeInTheDocument()
    expect(screen.getByText('1 succeeded')).toBeInTheDocument()
    expect(screen.getByText('1 failed')).toBeInTheDocument()

    // Done button closes and calls onComplete
    const doneButton = screen.getByRole('button', { name: 'Done' })
    await user.click(doneButton)
    expect(onComplete).toHaveBeenCalled()
  })
})
