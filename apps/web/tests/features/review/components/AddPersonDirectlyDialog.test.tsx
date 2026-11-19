import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { AddPersonDirectlyDialog } from '@/features/review/components/AddPersonDirectlyDialog'
import { apiUrl, corsHeaders } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { mockDecideResponseDto, mockWorkflow } from '../../../mocks/review'
import { server } from '../../../mocks/server'

describe('AddPersonDirectlyDialog', () => {
  it('renders direct add dialog form fields', async () => {
    await renderWithRouter(
      <AddPersonDirectlyDialog
        open
        onOpenChange={vi.fn()}
        eventId="event-1"
        workflows={[mockWorkflow]}
      />,
      { permissions: ['events.create'] },
    )

    expect(
      await screen.findByRole('heading', { name: 'Add person directly' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('textbox', { name: /Full name/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('textbox', { name: /Email address/i }),
    ).toBeInTheDocument()
  })

  it('validates required name and email before submitting', async () => {
    const user = userEvent.setup()
    let apiCalled = false

    server.use(
      http.post(`${apiUrl}/v1/staff/review/add-directly`, () => {
        apiCalled = true
        return HttpResponse.json(
          { data: mockDecideResponseDto },
          { headers: corsHeaders },
        )
      }),
    )

    await renderWithRouter(
      <AddPersonDirectlyDialog
        open
        onOpenChange={vi.fn()}
        eventId="event-1"
        workflows={[mockWorkflow]}
      />,
      { permissions: ['events.create'] },
    )

    const submitButton = screen.getByRole('button', { name: 'Add and admit' })
    await user.click(submitButton)

    expect(await screen.findByText('Name is required.')).toBeInTheDocument()
    expect(
      await screen.findByText('Please enter a valid email address.'),
    ).toBeInTheDocument()
    expect(apiCalled).toBe(false)
  })

  it('validates snowflake pattern for Discord ID', async () => {
    const user = userEvent.setup()

    await renderWithRouter(
      <AddPersonDirectlyDialog
        open
        onOpenChange={vi.fn()}
        eventId="event-1"
        workflows={[mockWorkflow]}
      />,
      { permissions: ['events.create'] },
    )

    const nameInput = screen.getByRole('textbox', { name: /Full name/i })
    const emailInput = screen.getByRole('textbox', { name: /Email address/i })
    const discordInput = screen.getByRole('textbox', { name: /Discord ID/i })

    await user.type(nameInput, 'Maya Chen')
    await user.type(emailInput, 'maya@example.com')
    await user.type(discordInput, '12345') // Invalid snowflake (too short)

    const submitButton = screen.getByRole('button', { name: 'Add and admit' })
    await user.click(submitButton)

    expect(
      await screen.findByText('Discord ID must be a 17-20 digit snowflake ID.'),
    ).toBeInTheDocument()
  })

  it('submits valid direct add request and notifies on success', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const onAdded = vi.fn()
    let recordedBody: unknown

    server.use(
      http.post(
        `${apiUrl}/v1/staff/review/add-directly`,
        async ({ request }) => {
          recordedBody = await request.json()
          return HttpResponse.json(
            { data: mockDecideResponseDto },
            { status: 201, headers: corsHeaders },
          )
        },
      ),
    )

    await renderWithRouter(
      <AddPersonDirectlyDialog
        open
        onOpenChange={onOpenChange}
        eventId="event-1"
        workflows={[mockWorkflow]}
        onAdded={onAdded}
      />,
      { permissions: ['events.create'] },
    )

    await user.type(
      screen.getByRole('textbox', { name: /Full name/i }),
      'Maya Chen',
    )
    await user.type(
      screen.getByRole('textbox', { name: /Email address/i }),
      'maya@example.com',
    )
    await user.type(
      screen.getByRole('textbox', { name: /Discord ID/i }),
      '123456789012345678',
    )

    const submitButton = screen.getByRole('button', { name: 'Add and admit' })
    await user.click(submitButton)

    expect(recordedBody).toEqual({
      eventId: 'event-1',
      workflowId: mockWorkflow.id,
      name: 'Maya Chen',
      email: 'maya@example.com',
      discordId: '123456789012345678',
      organization: null,
      teamId: null,
      reason: null,
    })
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(onAdded).toHaveBeenCalled()
  })
})
