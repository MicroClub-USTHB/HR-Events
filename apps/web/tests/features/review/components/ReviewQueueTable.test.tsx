import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ReviewQueueTable } from '@/features/review/components/ReviewQueueTable'
import type { ReviewQueueItem } from '@/features/review/types'

const mockPeople: ReviewQueueItem[] = [
  {
    id: 'person-1',
    personId: 'p-1',
    eventId: 'event-1',
    typeId: 'type-1',
    workflowId: 'wf-1',
    stageId: 'stage-1',
    teamId: null,
    sourceSubmissionId: 'sub-1',
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    discordId: '123456789012345678',
    organization: 'Math Lab',
    phone: null,
    hasUnresolvedMismatch: false,
  },
  {
    id: 'person-2',
    personId: 'p-2',
    eventId: 'event-1',
    typeId: 'type-1',
    workflowId: 'wf-1',
    stageId: 'stage-1',
    teamId: null,
    sourceSubmissionId: null,
    name: 'Alan Turing',
    email: 'alan@example.com',
    discordId: null,
    organization: null,
    phone: null,
    hasUnresolvedMismatch: true,
  },
]

describe('ReviewQueueTable', () => {
  it('renders candidates with details, mismatch badge, and submission type', () => {
    render(
      <ReviewQueueTable
        people={mockPeople}
        selectedIds={[]}
        onSelectionChange={vi.fn()}
        onReviewPerson={vi.fn()}
        canReview={true}
      />,
    )

    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument()
    expect(screen.getByText('ada@example.com')).toBeInTheDocument()
    expect(screen.getByText('Alan Turing')).toBeInTheDocument()
    expect(screen.getByText('Identity mismatch')).toBeInTheDocument()
    expect(screen.getByText('Submitted form')).toBeInTheDocument()
    expect(screen.getByText('Direct add')).toBeInTheDocument()
  })

  it('handles multi-select select all and individual toggle', async () => {
    const user = userEvent.setup()
    const onSelectionChange = vi.fn()

    render(
      <ReviewQueueTable
        people={mockPeople}
        selectedIds={['person-1']}
        onSelectionChange={onSelectionChange}
        onReviewPerson={vi.fn()}
        canReview={true}
      />,
    )

    const selectAllCheckbox = screen.getByLabelText(
      'Select all people on this page',
    )
    await user.click(selectAllCheckbox)
    expect(onSelectionChange).toHaveBeenCalledWith(['person-1', 'person-2'])

    const person2Checkbox = screen.getByLabelText('Select Alan Turing')
    await user.click(person2Checkbox)
    expect(onSelectionChange).toHaveBeenCalledWith(['person-1', 'person-2'])
  })

  it('triggers onReviewPerson when clicking Review', async () => {
    const user = userEvent.setup()
    const onReview = vi.fn()

    render(
      <ReviewQueueTable
        people={mockPeople}
        selectedIds={[]}
        onSelectionChange={vi.fn()}
        onReviewPerson={onReview}
        canReview={true}
      />,
    )

    const reviewButtons = screen.getAllByRole('button', { name: 'Review' })
    await user.click(reviewButtons[0])
    expect(onReview).toHaveBeenCalledWith(mockPeople[0])
  })

  it('allows viewing answers when canReadAnswers is true', async () => {
    const user = userEvent.setup()
    const onViewAnswers = vi.fn()

    render(
      <ReviewQueueTable
        people={mockPeople}
        selectedIds={[]}
        onSelectionChange={vi.fn()}
        onReviewPerson={vi.fn()}
        canReview={true}
        canReadAnswers={true}
        onViewAnswers={onViewAnswers}
      />,
    )

    const viewButton = screen.getByRole('button', { name: 'View answers' })
    await user.click(viewButton)
    expect(onViewAnswers).toHaveBeenCalledWith(mockPeople[0])
  })

  it('hides checkboxes and action buttons when canReview is false', () => {
    render(
      <ReviewQueueTable
        people={mockPeople}
        selectedIds={[]}
        onSelectionChange={vi.fn()}
        onReviewPerson={vi.fn()}
        canReview={false}
      />,
    )

    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Review' }),
    ).not.toBeInTheDocument()
  })
})
