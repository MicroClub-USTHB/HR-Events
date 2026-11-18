import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { EnumEmailStatusCodeError } from '@hr-event/contracts'
import type { EmailSendRequest, EventPermission } from '@hr-event/contracts'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EmailSendingPanel } from '@/features/email-templates'
import type {
  DeliveryFilters,
  SendWorkflowOption,
} from '@/features/email-templates'
import {
  deliveriesHandler,
  participantsWorkflow,
  previewHandler,
  sendError,
  sendHandler,
  sendPreviewDto,
  sendWorkflows,
} from '../../../mocks/email-sends'
import { apiUrl, corsHeaders, eventDto } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

interface HarnessProps {
  workflows?: readonly SendWorkflowOption[] | undefined
  workflowsFailed?: boolean
  logSenderOnly?: boolean
}

// The route keeps the delivery filters in the URL; here the harness keeps them in state.
function Harness({
  workflows,
  workflowsFailed = false,
  logSenderOnly,
}: HarnessProps) {
  const [filters, setFilters] = useState<DeliveryFilters>({
    kind: 'accepted',
    page: 1,
  })
  return (
    <EmailSendingPanel
      eventId={eventDto.id}
      workflows={workflows}
      workflowsFailed={workflowsFailed}
      filters={filters}
      onFiltersChange={setFilters}
      logSenderOnly={logSenderOnly}
    />
  )
}

async function renderPanel({
  permissions = ['events.email.send'],
  workflows = sendWorkflows,
  ...props
}: HarnessProps & { permissions?: EventPermission[] } = {}) {
  const listRequests: URL[] = []
  server.use(
    deliveriesHandler(
      () => [],
      (url) => listRequests.push(url),
    ),
  )
  await renderWithRouter(<Harness workflows={workflows} {...props} />, {
    permissions,
  })
  return { listRequests }
}

async function pick(label: string, option: string) {
  await userEvent.click(screen.getByRole('combobox', { name: label }))
  await userEvent.click(await screen.findByRole('option', { name: option }))
}

// Records every preview request, answering like the API.
function capturePreviews() {
  const bodies: EmailSendRequest[] = []
  server.use(
    http.post<never, EmailSendRequest>(
      `${apiUrl}/v1/staff/email/preview`,
      async ({ request }) => {
        bodies.push(await request.json())
        return HttpResponse.json(
          { data: sendPreviewDto },
          { status: 201, headers: corsHeaders },
        )
      },
    ),
  )
  return bodies
}

async function previewParticipants() {
  await pick('Workflow', 'Participants')
  await userEvent.click(screen.getByRole('button', { name: 'Preview' }))
  return screen.findByRole('region', { name: 'Send preview' })
}

describe('EmailSendingPanel', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('shows the composer: a workflow and an email to pick, Preview and Send waiting', async () => {
    await renderPanel()

    expect(screen.getByRole('heading', { name: 'Send emails' })).toBeVisible()
    expect(
      screen.getByRole('combobox', { name: 'Workflow' }),
    ).toHaveTextContent('Pick a workflow')
    expect(screen.getByRole('combobox', { name: 'Email' })).toHaveTextContent(
      'Acceptance',
    )
    expect(screen.getByRole('button', { name: 'Preview' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
    expect(
      screen.getByText('Preview first: Send needs the recipient count.'),
    ).toBeVisible()
  })

  it('chooses the only workflow for HR', async () => {
    await renderPanel({ workflows: [participantsWorkflow] })

    expect(
      screen.getByRole('combobox', { name: 'Workflow' }),
    ).toHaveTextContent('Participants')
    expect(screen.getByRole('button', { name: 'Preview' })).toBeEnabled()
  })

  it('says why no workflow can be picked yet', async () => {
    await renderPanel({ workflows: [] })
    expect(
      screen.getByText(
        'This event has no workflow yet. Create one in the Workflows tab first.',
      ),
    ).toBeVisible()
    expect(screen.getByRole('button', { name: 'Preview' })).toBeDisabled()
  })

  it('previews the picked workflow and email: the recipient count and the rendered sample', async () => {
    const previews = capturePreviews()
    await renderPanel()

    await pick('Workflow', 'Participants')
    await pick('Email', 'Rejection')
    await userEvent.click(screen.getByRole('button', { name: 'Preview' }))

    const card = await screen.findByRole('region', { name: 'Send preview' })
    expect(card).toHaveTextContent('48 recipients will receive this email.')
    expect(card).toHaveTextContent('You are in: Hackathon 2026')
    // The sample is shown as text: its escapes are undone, its HTML never injected.
    expect(card).toHaveTextContent('See you on <Saturday>.')
    expect(previews).toEqual([
      {
        eventId: eventDto.id,
        workflowId: participantsWorkflow.id,
        kind: 'rejected',
      },
    ])
    expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled()
  })

  it('shows that the recipients are being counted', async () => {
    server.use(
      http.post(`${apiUrl}/v1/staff/email/preview`, async () => {
        await delay('infinite')
        return HttpResponse.json({})
      }),
    )
    await renderPanel()
    await pick('Workflow', 'Participants')
    await userEvent.click(screen.getByRole('button', { name: 'Preview' }))

    expect(await screen.findByText('Counting the recipients…')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
  })

  it('hides a preview once the email changes, so Send never uses a stale count', async () => {
    server.use(previewHandler())
    await renderPanel()
    await previewParticipants()

    await pick('Email', 'Waitlist')

    expect(
      screen.queryByRole('region', { name: 'Send preview' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
  })

  it('asks to confirm the exact count, and sends only after confirming', async () => {
    let sent: EmailSendRequest | undefined
    server.use(
      previewHandler(),
      sendHandler((body) => {
        sent = body
      }),
    )
    await renderPanel()
    await previewParticipants()

    await userEvent.click(screen.getByRole('button', { name: 'Send' }))
    const dialog = await screen.findByRole('alertdialog', {
      name: 'Send the acceptance email to 48 recipients?',
    })
    expect(dialog).toHaveTextContent('Exactly 48 people will receive it.')
    expect(sent).toBeUndefined()

    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Send to 48 recipients' }),
    )

    expect(
      await screen.findByText(
        '48 emails queued. 2 people already received it.',
      ),
    ).toBeVisible()
    expect(sent).toEqual({
      eventId: eventDto.id,
      workflowId: participantsWorkflow.id,
      kind: 'accepted',
    })
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    // The preview is used up: another send needs a new preview.
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
  })

  it('sends nothing when the confirmation is cancelled', async () => {
    let sendCalls = 0
    server.use(
      previewHandler(),
      sendHandler(() => {
        sendCalls += 1
      }),
    )
    await renderPanel()
    await previewParticipants()

    await userEvent.click(screen.getByRole('button', { name: 'Send' }))
    await userEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Cancel',
      }),
    )

    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    expect(sendCalls).toBe(0)
  })

  it('names the staff left out of a rejection', async () => {
    server.use(
      previewHandler(),
      sendHandler(undefined, { queued: 5, alreadySent: 0, skippedStaff: 2 }),
    )
    await renderPanel()
    await previewParticipants()
    await userEvent.click(screen.getByRole('button', { name: 'Send' }))
    await userEvent.click(
      await screen.findByRole('button', { name: 'Send to 48 recipients' }),
    )

    expect(
      await screen.findByText(
        '5 emails queued. 2 staff members left out: staff never get this email.',
      ),
    ).toBeVisible()
  })

  it('works from the keyboard: preview, open the confirmation, and close it with Escape', async () => {
    server.use(previewHandler())
    await renderPanel({ workflows: [participantsWorkflow] })
    const user = userEvent.setup()

    screen.getByRole('button', { name: 'Preview' }).focus()
    await user.keyboard('{Enter}')
    await screen.findByRole('region', { name: 'Send preview' })

    const send = screen.getByRole('button', { name: 'Send' })
    send.focus()
    await user.keyboard(' ')
    expect(await screen.findByRole('alertdialog')).toBeVisible()

    await user.keyboard('{Escape}')
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    await waitFor(() => expect(send).toHaveFocus())
  })

  describe('refusals', () => {
    it('says nobody is waiting when the API finds no recipient (409)', async () => {
      server.use(
        http.post(`${apiUrl}/v1/staff/email/preview`, () =>
          sendError(409, EnumEmailStatusCodeError.noRecipients),
        ),
      )
      await renderPanel()
      await pick('Workflow', 'Participants')
      await userEvent.click(screen.getByRole('button', { name: 'Preview' }))

      expect(
        await screen.findByText(
          'Nobody in this workflow is waiting for this email.',
        ),
      ).toBeVisible()
      expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
    })

    it('says a template is missing (409)', async () => {
      server.use(
        http.post(`${apiUrl}/v1/staff/email/preview`, () =>
          sendError(409, EnumEmailStatusCodeError.sendTemplateMissing),
        ),
      )
      await renderPanel()
      await pick('Workflow', 'Participants')
      await userEvent.click(screen.getByRole('button', { name: 'Preview' }))

      expect(
        await screen.findByText(/Some recipients have no template/),
      ).toBeVisible()
    })

    it('says the permission is missing when the API refuses (403)', async () => {
      server.use(
        http.post(`${apiUrl}/v1/staff/email/preview`, () => sendError(403)),
      )
      await renderPanel()
      await pick('Workflow', 'Participants')
      await userEvent.click(screen.getByRole('button', { name: 'Preview' }))

      expect(
        await screen.findByText('You do not have permission to send emails.'),
      ).toBeVisible()
    })

    it('keeps the confirmation open with the reason when the send is refused (401)', async () => {
      // The api client sends the member to the sign-in page, which jsdom reports as not implemented.
      vi.spyOn(console, 'error').mockImplementation(() => {})
      server.use(
        previewHandler(),
        http.post(`${apiUrl}/v1/staff/email/send`, () => sendError(401)),
      )
      await renderPanel()
      await previewParticipants()
      await userEvent.click(screen.getByRole('button', { name: 'Send' }))
      const dialog = await screen.findByRole('alertdialog')
      await userEvent.click(
        within(dialog).getByRole('button', { name: 'Send to 48 recipients' }),
      )

      expect(
        await within(dialog).findByText(
          'Your session has ended. Sign in again.',
        ),
      ).toBeVisible()
    })
  })

  describe('permissions', () => {
    it('shows no sending control and requests nothing without events.email.send', async () => {
      const { listRequests } = await renderPanel({
        permissions: ['events.create', 'events.responses.read'],
      })

      expect(
        screen.queryByRole('heading', { name: 'Send emails' }),
      ).not.toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'Preview' }),
      ).not.toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'Send' }),
      ).not.toBeInTheDocument()
      expect(
        screen.queryByRole('heading', { name: 'Deliveries' }),
      ).not.toBeInTheDocument()
      // Give a stray request time to show itself.
      await new Promise((resolve) => setTimeout(resolve, 50))
      expect(listRequests).toEqual([])
    })
  })

  describe('log sender', () => {
    it('warns that emails only reach the server log', async () => {
      await renderPanel()
      expect(
        screen.getByRole('note', { name: 'Emails are not delivered' }),
      ).toHaveTextContent('Emails are only written to the server log')
    })

    it('shows no warning once a real provider sends them', async () => {
      await renderPanel({ logSenderOnly: false })
      expect(
        screen.queryByRole('note', { name: 'Emails are not delivered' }),
      ).not.toBeInTheDocument()
    })
  })
})
