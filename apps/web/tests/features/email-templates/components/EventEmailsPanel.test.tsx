import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import type {
  CreateEmailTemplateDto,
  EmailTemplateDto,
  EventPermission,
} from '@hr-event/contracts'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { EventEmailsPanel } from '@/features/email-templates'
import type { TemplateKind } from '@/features/email-templates'
import {
  acceptedDefaultDto,
  acceptedOverrideDto,
  apiUrl,
  corsHeaders,
  defaultTemplateDtos,
  eventDto,
  participantTypeDto,
  personTypeDtos,
  rejectedDefaultDto,
} from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const personTypes = personTypeDtos.map((dto) => ({
  id: dto.id,
  name: dto.name,
  archived: dto.archivedAt !== null,
}))

function answerTemplates(templates: EmailTemplateDto[]) {
  server.use(
    http.get(`${apiUrl}/v1/staff/email-template/list`, () =>
      HttpResponse.json({ data: templates }, { headers: corsHeaders }),
    ),
  )
  return templates
}

function Harness({ archived }: { archived: boolean }) {
  const [kind, setKind] = useState<TemplateKind>('accepted')
  return (
    <EventEmailsPanel
      eventId={eventDto.id}
      eventArchived={archived}
      personTypes={personTypes}
      kind={kind}
      onKindChange={setKind}
    />
  )
}

// The route keeps the kind on screen in the URL; here the harness keeps it in state.
async function pickTemplate(name: string) {
  await userEvent.click(screen.getByRole('combobox', { name: 'Template' }))
  await userEvent.click(await screen.findByRole('option', { name }))
}

async function renderPanel({
  permissions = ['events.create'],
  archived = false,
}: { permissions?: EventPermission[]; archived?: boolean } = {}) {
  await renderWithRouter(<Harness archived={archived} />, { permissions })
}

describe('EventEmailsPanel', () => {
  it('says which email applies, for everyone and per type', async () => {
    await renderPanel()

    const accepted = await screen.findByRole('region', { name: 'Acceptance' })
    const banner = within(accepted).getByRole('note')
    expect(banner).toHaveTextContent('Uses the shared default')
    expect(banner).toHaveTextContent('Subject: You are in: {{eventName}}')
    expect(banner).toHaveTextContent(
      'jury: this event’s own email for this type',
    )
    expect(
      within(accepted).getByRole('list', {
        name: 'This event’s own acceptance emails',
      }),
    ).toHaveTextContent('Judge {{eventName}}')

    await pickTemplate('Waitlist')
    expect(
      within(screen.getByRole('region', { name: 'Waitlist' })).getByRole(
        'note',
      ),
    ).toHaveTextContent('No email for every person type yet')
  })

  it('starts an override from the text in use, then removes it', async () => {
    const templates = answerTemplates([
      ...defaultTemplateDtos,
      acceptedOverrideDto,
    ])
    let sent: CreateEmailTemplateDto | undefined
    server.use(
      http.post<never, CreateEmailTemplateDto>(
        `${apiUrl}/v1/staff/email-template/create`,
        async ({ request }) => {
          sent = await request.json()
          const dto: EmailTemplateDto = {
            ...rejectedDefaultDto,
            id: '7a1e2c3d-4b5f-4a6e-8c7d-9e0f1a2b3c20',
            eventId: eventDto.id,
            subject: sent.subject,
            body: sent.body,
          }
          templates.push(dto)
          return HttpResponse.json(
            { data: dto },
            { status: 201, headers: corsHeaders },
          )
        },
      ),
      http.delete<{ id: string }>(
        `${apiUrl}/v1/staff/email-template/delete/:id`,
        ({ params }) => {
          const index = templates.findIndex(({ id }) => id === params.id)
          const [removed] = templates.splice(index, 1)
          return HttpResponse.json({ data: removed }, { headers: corsHeaders })
        },
      ),
    )
    await renderPanel()

    await screen.findByRole('region', { name: 'Acceptance' })
    await pickTemplate('Rejection')
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Override the rejection email for this event',
      }),
    )
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByLabelText('Subject')).toHaveValue(
      'About {{eventName}}',
    )
    await userEvent.clear(within(dialog).getByLabelText('Subject'))
    await userEvent.type(
      within(dialog).getByLabelText('Subject'),
      'Hackathon news',
    )
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))

    expect(
      await screen.findByText('This event now has its own rejection email.'),
    ).toBeInTheDocument()
    expect(sent).toMatchObject({
      eventId: eventDto.id,
      personTypeId: null,
      kind: 'rejected',
      subject: 'Hackathon news',
    })
    const rejected = screen.getByRole('region', { name: 'Rejection' })
    expect(await within(rejected).findByRole('note')).toHaveTextContent(
      'Uses this event’s own email',
    )

    await userEvent.click(
      within(rejected).getByRole('button', {
        name: 'Remove override: the rejection email for every person type',
      }),
    )
    await userEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Remove override',
      }),
    )
    expect(
      await screen.findByText(
        'This event now uses the default rejection email for every person type.',
      ),
    ).toBeInTheDocument()
    expect(within(rejected).getByRole('note')).toHaveTextContent(
      'Uses the shared default',
    )
    expect(screen.getByRole('heading', { name: 'Templates' })).toHaveFocus()
  })

  it('starts from the text the chosen type uses, until it is edited', async () => {
    answerTemplates([
      ...defaultTemplateDtos,
      {
        ...acceptedDefaultDto,
        id: '7a1e2c3d-4b5f-4a6e-8c7d-9e0f1a2b3c21',
        personTypeId: participantTypeDto.id,
        subject: 'Welcome, participant',
      },
    ])
    await renderPanel()

    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Override the acceptance email for this event',
      }),
    )
    const dialog = await screen.findByRole('dialog')
    const subject = within(dialog).getByLabelText('Subject')
    expect(subject).toHaveValue('You are in: {{eventName}}')

    const pickType = async (name: string) => {
      await userEvent.click(
        within(dialog).getByRole('combobox', { name: 'Person type' }),
      )
      await userEvent.click(await screen.findByRole('option', { name }))
    }
    await pickType('participant')
    expect(subject).toHaveValue('Welcome, participant')

    // Edited text stays when the type changes.
    await userEvent.type(subject, '!')
    await pickType('Every person type')
    expect(subject).toHaveValue('Welcome, participant!')
  })

  it('is read-only for an archived event', async () => {
    await renderPanel({ archived: true })

    const accepted = await screen.findByRole('region', { name: 'Acceptance' })
    expect(
      screen.queryByRole('button', { name: /^Override the/ }),
    ).not.toBeInTheDocument()
    expect(
      within(accepted).queryByRole('button', { name: /^Remove override/ }),
    ).not.toBeInTheDocument()
    expect(
      within(accepted).getByRole('button', {
        name: 'View the acceptance email for jury',
      }),
    ).toBeInTheDocument()
  })

  it('shows a load error with a retry', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/email-template/list`, () =>
        HttpResponse.json({}, { status: 500, headers: corsHeaders }),
      ),
    )
    await renderPanel()

    expect(
      await screen.findByText('The emails could not be loaded'),
    ).toBeInTheDocument()
    answerTemplates([...defaultTemplateDtos])
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(
      await screen.findByRole('region', { name: 'Acceptance' }),
    ).toBeInTheDocument()
  })
})
