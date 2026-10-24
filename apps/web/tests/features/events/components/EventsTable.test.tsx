import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EventsTable } from '@/features/events'
import { toHrEvent } from '@/features/events/api/mappers'
import { eventDto } from '../../../mocks/handlers'

describe('EventsTable', () => {
  it('renders one row per event with its name and registration status', () => {
    render(<EventsTable events={[toHrEvent(eventDto)]} />)

    expect(screen.getByText('Hackathon')).toBeInTheDocument()
    expect(screen.getByText('open')).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(2)
  })
})
