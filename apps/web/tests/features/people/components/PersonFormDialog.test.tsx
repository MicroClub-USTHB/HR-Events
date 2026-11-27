import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import type { EventPerson } from '@/features/people'
import { PersonFormDialog } from '@/features/people/components/PersonFormDialog'
import {
  apiUrl,
  corsHeaders,
  participantPersonDto,
} from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const person: EventPerson = {
  id: participantPersonDto.eventPersonId,
  personId: participantPersonDto.personId,
  eventId: participantPersonDto.eventId,
  typeId: participantPersonDto.typeId,
  workflowId: participantPersonDto.workflowId,
  stageId: participantPersonDto.stageId,
  teamId: participantPersonDto.teamId,
  teamTypedName: null,
  sourceSubmissionId: null,
  name: 'Amina K.',
  email: 'amina@example.com',
  discordId: '234567890123456789',
  organization: null,
  phone: null,
  hasUnresolvedMismatch: false,
}

function captureUpdate() {
  const bodies: unknown[] = []
  server.use(
    http.put(`${apiUrl}/v1/staff/person/update/:id`, async ({ request }) => {
      const body = await request.json()
      bodies.push(body)
      return HttpResponse.json(
        { data: { ...participantPersonDto, ...Object(body) } },
        { headers: corsHeaders },
      )
    }),
  )
  return bodies
}

async function renderDialog() {
  const onOpenChange = vi.fn()
  const onSaved = vi.fn()
  await renderWithRouter(
    <PersonFormDialog
      open
      onOpenChange={onOpenChange}
      person={person}
      onSaved={onSaved}
    />,
  )
  const dialog = await screen.findByRole('dialog', { name: 'Edit the person' })
  return { dialog, onOpenChange, onSaved }
}

describe('PersonFormDialog', () => {
  it('starts from the person and sends only what changed', async () => {
    const bodies = captureUpdate()
    const { dialog, onSaved } = await renderDialog()

    expect(within(dialog).getByLabelText(/^Name/)).toHaveValue('Amina K.')
    await userEvent.clear(within(dialog).getByLabelText(/^Name/))
    await userEvent.click(within(dialog).getByLabelText(/^Name/))
    await userEvent.paste('Amina Kaci')
    await userEvent.click(within(dialog).getByLabelText(/^Phone/))
    await userEvent.paste('0555')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Save changes' }),
    )

    await vi.waitFor(() => expect(onSaved).toHaveBeenCalled())
    expect(bodies).toEqual([{ name: 'Amina Kaci', phone: '0555' }])
  })

  it('clears an emptied Discord ID with null and lower-cases the email', async () => {
    const bodies = captureUpdate()
    const { dialog, onSaved } = await renderDialog()

    await userEvent.clear(within(dialog).getByLabelText(/^Discord ID/))
    await userEvent.clear(within(dialog).getByLabelText(/^Email/))
    await userEvent.click(within(dialog).getByLabelText(/^Email/))
    await userEvent.paste('Amina.K@Example.com')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Save changes' }),
    )

    await vi.waitFor(() => expect(onSaved).toHaveBeenCalled())
    expect(bodies).toEqual([{ email: 'amina.k@example.com', discordId: null }])
  })

  it('checks the fields before sending anything', async () => {
    const bodies = captureUpdate()
    const { dialog } = await renderDialog()

    await userEvent.clear(within(dialog).getByLabelText(/^Name/))
    await userEvent.clear(within(dialog).getByLabelText(/^Email/))
    await userEvent.click(within(dialog).getByLabelText(/^Email/))
    await userEvent.paste('not-an-email')
    await userEvent.clear(within(dialog).getByLabelText(/^Discord ID/))
    await userEvent.click(within(dialog).getByLabelText(/^Discord ID/))
    await userEvent.paste('12345')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Save changes' }),
    )

    expect(within(dialog).getByText('Enter a name.')).toBeVisible()
    expect(
      within(dialog).getByText(
        'Enter a valid email, such as name@example.com.',
      ),
    ).toBeVisible()
    expect(
      within(dialog).getByText('A Discord ID is 17 to 20 digits.'),
    ).toBeVisible()
    expect(bodies).toEqual([])
  })

  it('puts a taken email under the email field', async () => {
    server.use(
      http.put(`${apiUrl}/v1/staff/person/update/:id`, () =>
        HttpResponse.json(
          { statusCode: 51210 },
          { status: 409, headers: corsHeaders },
        ),
      ),
    )
    const { dialog, onSaved } = await renderDialog()

    await userEvent.clear(within(dialog).getByLabelText(/^Email/))
    await userEvent.click(within(dialog).getByLabelText(/^Email/))
    await userEvent.paste('yanis@example.com')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Save changes' }),
    )

    expect(
      await within(dialog).findByText('The person was not saved'),
    ).toBeVisible()
    expect(
      within(dialog).getAllByText(
        'This email already belongs to another person.',
      ),
    ).toHaveLength(2)
    expect(onSaved).not.toHaveBeenCalled()
  })

  it('closes without a request when nothing changed', async () => {
    const bodies = captureUpdate()
    const { dialog, onOpenChange, onSaved } = await renderDialog()

    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Save changes' }),
    )

    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(onSaved).not.toHaveBeenCalled()
    expect(bodies).toEqual([])
  })
})
