import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { toReviewQueueItem } from '@/features/review/api/mappers'
import { ReviewDecisionDialog } from '@/features/review/components/ReviewDecisionDialog'
import { apiUrl, corsHeaders } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import {
  mockDecideResponseDto,
  mockPersonDto1,
  mockWorkflow,
  mockWorkflowWithMultipleStages,
} from '../../../mocks/review'
import { server } from '../../../mocks/server'

const person = toReviewQueueItem(mockPersonDto1)

describe('ReviewDecisionDialog', () => {
  it('renders person information inside dialog', async () => {
    await renderWithRouter(
      <ReviewDecisionDialog
        open
        onOpenChange={vi.fn()}
        person={person}
        workflow={mockWorkflow}
      />,
      { permissions: ['events.review'] },
    )

    expect(
      await screen.findByRole('heading', { name: 'Review decision' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Samira Belkacem')).toBeInTheDocument()
    expect(screen.getByText('samira@example.com')).toBeInTheDocument()
  })

  it('submits an accepted decision without requiring a reason', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const onSuccess = vi.fn()
    let recordedBody: unknown

    server.use(
      http.post(`${apiUrl}/v1/staff/review/decide`, async ({ request }) => {
        recordedBody = await request.json()
        return HttpResponse.json(
          { data: mockDecideResponseDto },
          { headers: corsHeaders },
        )
      }),
    )

    await renderWithRouter(
      <ReviewDecisionDialog
        open
        onOpenChange={onOpenChange}
        person={person}
        workflow={mockWorkflow}
        onSuccess={onSuccess}
      />,
      { permissions: ['events.review'] },
    )

    const confirmButton = screen.getByRole('button', {
      name: 'Confirm decision',
    })
    await user.click(confirmButton)

    expect(recordedBody).toEqual({
      eventPersonId: person.id,
      outcome: 'accepted',
      reason: null,
      targetStageId: null,
    })
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(onSuccess).toHaveBeenCalled()
  })

  it('blocks rejection without a reason and shows inline error message', async () => {
    const user = userEvent.setup()
    let apiCalled = false

    server.use(
      http.post(`${apiUrl}/v1/staff/review/decide`, () => {
        apiCalled = true
        return HttpResponse.json(
          { data: mockDecideResponseDto },
          { headers: corsHeaders },
        )
      }),
    )

    await renderWithRouter(
      <ReviewDecisionDialog
        open
        onOpenChange={vi.fn()}
        person={person}
        workflow={mockWorkflow}
      />,
      { permissions: ['events.review'] },
    )

    // Select Reject
    const rejectRadio = screen.getByRole('radio', { name: 'Reject' })
    await user.click(rejectRadio)

    // Try to confirm without typing reason
    const confirmButton = screen.getByRole('button', {
      name: 'Confirm decision',
    })
    await user.click(confirmButton)

    // Inline error must be shown, API must NOT have been called
    expect(
      await screen.findByText('A reason is required when rejecting a person.'),
    ).toBeInTheDocument()
    expect(apiCalled).toBe(false)
  })

  it('allows rejection when a reason is provided', async () => {
    const user = userEvent.setup()
    let recordedBody: unknown

    server.use(
      http.post(`${apiUrl}/v1/staff/review/decide`, async ({ request }) => {
        recordedBody = await request.json()
        return HttpResponse.json(
          {
            data: {
              ...mockDecideResponseDto,
              outcome: 'rejected',
              reason: 'Not qualified',
            },
          },
          { headers: corsHeaders },
        )
      }),
    )

    await renderWithRouter(
      <ReviewDecisionDialog
        open
        onOpenChange={vi.fn()}
        person={person}
        workflow={mockWorkflow}
      />,
      { permissions: ['events.review'] },
    )

    // Select Reject
    const rejectRadio = screen.getByRole('radio', { name: 'Reject' })
    await user.click(rejectRadio)

    // Type reason
    const reasonInput = screen.getByRole('textbox', { name: /Reason/i })
    await user.type(reasonInput, 'Not qualified for this track')

    // Confirm
    const confirmButton = screen.getByRole('button', {
      name: 'Confirm decision',
    })
    await user.click(confirmButton)

    expect(recordedBody).toEqual({
      eventPersonId: person.id,
      outcome: 'rejected',
      reason: 'Not qualified for this track',
      targetStageId: null,
    })
  })

  it('shows target stage select when multiple stages exist for the outcome', async () => {
    await renderWithRouter(
      <ReviewDecisionDialog
        open
        onOpenChange={vi.fn()}
        person={person}
        workflow={mockWorkflowWithMultipleStages}
      />,
      { permissions: ['events.review'] },
    )

    // mockWorkflowWithMultipleStages has 2 accepted stages
    expect(screen.getByText('Target stage')).toBeInTheDocument()
    expect(
      screen.getByRole('combobox', { name: 'Target stage *' }),
    ).toBeInTheDocument()
  })

  it('allows viewing submission answers if user has events.responses.read permission', async () => {
    const user = userEvent.setup()

    await renderWithRouter(
      <ReviewDecisionDialog
        open
        onOpenChange={vi.fn()}
        person={person}
        workflow={mockWorkflow}
      />,
      { permissions: ['events.review', 'events.responses.read'] },
    )

    const toggleButton = screen.getByRole('button', {
      name: 'View application answers',
    })
    expect(toggleButton).toBeInTheDocument()

    await user.click(toggleButton)

    // Answers from mockSubmissionDetailDto should be displayed
    expect(
      await screen.findByText('3 years in TypeScript & React'),
    ).toBeInTheDocument()
  })
})
