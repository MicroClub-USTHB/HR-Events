import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import type {
  CreateEmailTemplateDto,
  EmailTemplateDto,
  EventPermission,
} from '@hr-event/contracts'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { EmailTemplatesSettings } from '@/features/email-templates'
import type { TemplateKind } from '@/features/email-templates'
import {
  acceptedDefaultDto,
  apiUrl,
  corsHeaders,
  defaultTemplateDtos,
  juryTypeDto,
  personTypeDtos,
} from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const personTypes = personTypeDtos.map((dto) => ({
  id: dto.id,
  name: dto.name,
  archived: dto.archivedAt !== null,
}))

// The list answers with `templates` as it is at each request, so a test changes it the way the API would.
function answerTemplates(
  templates: EmailTemplateDto[] = [...defaultTemplateDtos],
) {
  server.use(
    http.get(`${apiUrl}/v1/staff/email-template/list`, () =>
      HttpResponse.json({ data: templates }, { headers: corsHeaders }),
    ),
  )
  return templates
}

function Harness() {
  const [kind, setKind] = useState<TemplateKind>('accepted')
  return (
    <EmailTemplatesSettings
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

async function renderSettings(
  permissions: EventPermission[] = ['events.create'],
) {
  await renderWithRouter(<Harness />, {
    permissions,
  })
  const toggle = screen.queryByRole('button', { name: 'Email templates' })
  if (toggle) {
    await userEvent.click(toggle)
  }
}

const kindSection = (name: string) => screen.getByRole('region', { name })

describe('EmailTemplatesSettings', () => {
  it('is not shown to a member who cannot read templates', async () => {
    await renderSettings(['events.review'])
    expect(
      screen.queryByRole('button', { name: 'Email templates' }),
    ).not.toBeInTheDocument()
  })

  it('shows one kind at a time, and says which kind has none', async () => {
    await renderSettings()

    const accepted = await screen.findByRole('region', { name: 'Acceptance' })
    expect(
      within(accepted).getByText('You are in: {{eventName}}'),
    ).toBeInTheDocument()
    expect(within(accepted).getByText('Every person type')).toBeInTheDocument()
    expect(
      screen.queryByRole('region', { name: 'Rejection' }),
    ).not.toBeInTheDocument()

    await pickTemplate('Waitlist')
    expect(
      within(kindSection('Waitlist')).getByText(
        /No default for every person type yet/,
      ),
    ).toBeInTheDocument()
    await pickTemplate('Rejection')
    expect(
      within(kindSection('Rejection')).getByText('About {{eventName}}'),
    ).toBeInTheDocument()
  })

  it('is read-only without events.create', async () => {
    await renderSettings(['events.email.send'])

    const accepted = await screen.findByRole('region', { name: 'Acceptance' })
    expect(
      within(accepted).queryByRole('button', { name: /^Add/ }),
    ).not.toBeInTheDocument()
    await userEvent.click(
      within(accepted).getByRole('button', {
        name: 'View the acceptance email for every person type',
      }),
    )
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByLabelText('Subject')).toHaveAttribute('readonly')
    expect(
      within(dialog).queryByRole('button', { name: 'Save' }),
    ).not.toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: 'Preview' }),
    ).toBeEnabled()
  })

  it('adds a default with a variable inserted at the cursor', async () => {
    const templates = answerTemplates()
    let sent: CreateEmailTemplateDto | undefined
    server.use(
      http.post<never, CreateEmailTemplateDto>(
        `${apiUrl}/v1/staff/email-template/create`,
        async ({ request }) => {
          sent = await request.json()
          const dto: EmailTemplateDto = {
            ...acceptedDefaultDto,
            id: '7a1e2c3d-4b5f-4a6e-8c7d-9e0f1a2b3c10',
            eventId: null,
            personTypeId: sent.personTypeId ?? null,
            kind: sent.kind,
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
    )
    await renderSettings()

    await screen.findByRole('region', { name: 'Acceptance' })
    await pickTemplate('Waitlist')
    await userEvent.click(
      await screen.findByRole('button', { name: 'Add a waitlist email' }),
    )
    const dialog = await screen.findByRole('dialog')
    await userEvent.type(
      within(dialog).getByLabelText('Subject'),
      'On the list',
    )
    const body = within(dialog).getByLabelText('Email')
    await userEvent.type(body, 'Hi , see you')
    // Caret after "Hi ": the variable goes there.
    ;(body as HTMLTextAreaElement).setSelectionRange(3, 3)
    await userEvent.click(
      within(dialog).getByRole('button', { name: /^Insert \{\{name\}\}/ }),
    )
    expect(body).toHaveValue('Hi {{name}}, see you')
    // No QR code outside an acceptance.
    expect(
      within(dialog).queryByRole('button', { name: /^Insert \{\{qrCode\}\}/ }),
    ).not.toBeInTheDocument()

    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))

    expect(
      await screen.findByText('The waitlist email is added.'),
    ).toBeInTheDocument()
    expect(sent).toEqual({
      eventId: null,
      personTypeId: null,
      kind: 'waitlisted',
      subject: 'On the list',
      body: 'Hi {{name}}, see you',
    })
    await waitFor(() =>
      expect(
        within(kindSection('Waitlist')).getByText('On the list'),
      ).toBeInTheDocument(),
    )
  })

  it('flags unknown variables and does not save them', async () => {
    let created = false
    server.use(
      http.post(`${apiUrl}/v1/staff/email-template/create`, () => {
        created = true
        return HttpResponse.json({}, { status: 500, headers: corsHeaders })
      }),
    )
    await renderSettings()

    await screen.findByRole('region', { name: 'Acceptance' })
    await pickTemplate('Rejection')
    await userEvent.click(
      await screen.findByRole('button', { name: 'Add a rejection email' }),
    )
    const dialog = await screen.findByRole('dialog')
    await userEvent.type(within(dialog).getByLabelText('Subject'), 'Sorry')
    // Pasted: typing treats braces as key names.
    await userEvent.click(within(dialog).getByLabelText('Email'))
    await userEvent.paste('Your code {{qrCode}}')

    expect(
      within(dialog).getByText(/Not allowed in this email: \{\{qrCode\}\}/),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: 'Preview' }),
    ).toBeDisabled()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    expect(created).toBe(false)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('previews the text as plain text', async () => {
    await renderSettings()

    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Edit the acceptance email for every person type',
      }),
    )
    const dialog = await screen.findByRole('dialog')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Preview' }),
    )

    const preview = await within(dialog).findByRole('region', {
      name: 'Preview',
    })
    expect(
      within(preview).getByText('You are in: Sample Event'),
    ).toBeInTheDocument()
    expect(preview).toHaveTextContent('Hi Sample Person,')
    expect(preview).toHaveTextContent('[QR code]')

    // A changed text makes the preview out of date.
    await userEvent.type(within(dialog).getByLabelText('Subject'), '!')
    expect(
      within(dialog).queryByRole('region', { name: 'Preview' }),
    ).not.toBeInTheDocument()
    expect(
      within(dialog).getByText(/changed since the preview/),
    ).toBeInTheDocument()
  })

  it('removes a default for one person type after a confirmation', async () => {
    const juryDefault: EmailTemplateDto = {
      ...acceptedDefaultDto,
      id: '7a1e2c3d-4b5f-4a6e-8c7d-9e0f1a2b3c11',
      personTypeId: juryTypeDto.id,
      subject: 'Jury welcome',
    }
    const templates = answerTemplates([...defaultTemplateDtos, juryDefault])
    server.use(
      http.delete(`${apiUrl}/v1/staff/email-template/delete/:id`, () => {
        templates.splice(templates.indexOf(juryDefault), 1)
        return HttpResponse.json(
          { data: juryDefault },
          { headers: corsHeaders },
        )
      }),
    )
    await renderSettings()

    const accepted = await screen.findByRole('region', { name: 'Acceptance' })
    // The every-type default cannot be removed: events fall back to it.
    expect(
      within(accepted).getAllByRole('button', { name: /^Remove/ }),
    ).toHaveLength(1)
    await userEvent.click(
      within(accepted).getByRole('button', {
        name: 'Remove: the acceptance email for jury',
      }),
    )
    await userEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Remove',
      }),
    )

    expect(
      await screen.findByText('The acceptance email for jury is removed.'),
    ).toBeInTheDocument()
    expect(screen.queryByText('Jury welcome')).not.toBeInTheDocument()
  })

  it('shows a load error with a retry', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/email-template/list`, () =>
        HttpResponse.json({}, { status: 500, headers: corsHeaders }),
      ),
    )
    await renderSettings()

    expect(
      await screen.findByText('The email templates could not be loaded'),
    ).toBeInTheDocument()
    answerTemplates()
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(
      await screen.findByRole('region', { name: 'Acceptance' }),
    ).toBeInTheDocument()
  })
})
