import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import type {
  CreateFormFieldDto,
  EventPermission,
  FormDetailDto,
  LinkWebhookDto,
} from '@hr-event/contracts'
import { EnumFormStatusCodeError } from '@hr-event/contracts'
import { describe, expect, it } from 'vitest'
import { FormBuilderPage } from '@/features/forms'
import type { FormView } from '@/features/forms'
import { draftFormDto, trackFieldDto } from '../../../mocks/forms'
import { apiUrl, corsHeaders, eventDto } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const workflows = [
  { id: '4d9f0a1b-0000-4000-8000-000000000001', name: 'Participants' },
]

function answerForm(form: FormDetailDto) {
  server.use(
    http.get(`${apiUrl}/v1/staff/form/get/${form.id}`, () =>
      HttpResponse.json({ data: form }, { headers: corsHeaders }),
    ),
  )
}

async function renderBuilder(
  permissions: EventPermission[] = ['events.create'],
  eventArchived = false,
  view: FormView = 'builder',
) {
  await renderWithRouter(
    <FormBuilderPage
      eventId={eventDto.id}
      formId={draftFormDto.id}
      eventArchived={eventArchived}
      workflows={workflows}
      view={view}
    />,
    { permissions },
  )
}

describe('FormBuilderPage', () => {
  it('lists the fields in order, edits the first and previews the form', async () => {
    answerForm(draftFormDto)
    await renderBuilder()

    const fields = await screen.findByRole('region', { name: 'Fields' })
    const rows = within(fields).getAllByRole('listitem')
    expect(rows[0]).toHaveTextContent('Discord ID')
    expect(rows[1]).toHaveTextContent('Track')
    expect(
      within(fields).getByRole('button', { name: 'Move Track' }),
    ).toBeVisible()

    expect(
      screen.getByRole('heading', { name: 'Field: Discord ID' }),
    ).toBeVisible()
  })

  it('previews the form on its own screen, at desktop or phone width', async () => {
    answerForm(draftFormDto)
    await renderBuilder(['events.create'], false, 'preview')

    const preview = await screen.findByRole('region', { name: 'Preview' })
    expect(within(preview).getByText('Web')).toBeVisible()
    expect(within(preview).getByText('AI')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Desktop' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Phone' }))
    expect(screen.getByRole('button', { name: 'Phone' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    // The fields and their properties belong to the Build screen.
    expect(
      screen.queryByRole('region', { name: 'Fields' }),
    ).not.toBeInTheDocument()
  })

  it('is read-only without events.create', async () => {
    answerForm(draftFormDto)
    await renderBuilder(['events.review'])

    await screen.findByRole('region', { name: 'Fields' })
    expect(
      screen.queryByRole('button', { name: 'New field' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /^Move / }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Open' }),
    ).not.toBeInTheDocument()
    expect(screen.getByLabelText(/^Label/)).toBeDisabled()
  })

  it('is read-only when the event is archived, even with events.create', async () => {
    answerForm(draftFormDto)
    await renderBuilder(['events.create'], true)

    expect(await screen.findByText('This event is archived')).toBeVisible()
    expect(
      screen.queryByRole('button', { name: 'New field' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Settings' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('region', { name: 'MCID webhook' }),
    ).not.toBeInTheDocument()
    expect(screen.getByLabelText(/^Label/)).toBeDisabled()
  })

  it('adds a ready field in one click from the palette and opens its properties', async () => {
    answerForm(draftFormDto)
    let sent: CreateFormFieldDto | undefined
    server.use(
      http.post(`${apiUrl}/v1/staff/form/field/create`, async ({ request }) => {
        sent = (await request.json()) as CreateFormFieldDto
        return HttpResponse.json(
          {
            data: {
              ...trackFieldDto,
              id: '6f1a2b3c-0000-4000-8000-000000000004',
              key: sent.key,
              label: sent.label,
              type: sent.type,
              options: sent.options ?? null,
              required: sent.required,
              helpText: null,
              position: 3,
            },
          },
          { status: 201, headers: corsHeaders },
        )
      }),
    )
    const user = userEvent.setup()
    await renderBuilder()

    const palette = await screen.findByRole('region', { name: 'Add a field' })
    await user.click(within(palette).getByRole('button', { name: 'Dropdown' }))

    expect(sent).toMatchObject({
      type: 'dropdown',
      label: 'Dropdown',
      key: 'dropdown',
      required: false,
      options: ['Option 1', 'Option 2'],
    })
    expect(
      await screen.findByRole('heading', { name: 'Field: Dropdown' }),
    ).toBeVisible()
  })

  it('offers no palette field to a read-only member', async () => {
    answerForm(draftFormDto)
    await renderBuilder(['events.review'])

    const palette = await screen.findByRole('region', { name: 'Add a field' })
    for (const button of within(palette).getAllByRole('button')) {
      expect(button).toBeDisabled()
    }
  })

  it('keeps the team field out of the palette when the form cannot have one', async () => {
    answerForm({ ...draftFormDto, purpose: 'other' })
    await renderBuilder()

    const palette = await screen.findByRole('region', { name: 'Add a field' })
    expect(within(palette).getByRole('button', { name: 'Team' })).toBeDisabled()
    expect(
      within(palette).getByRole('button', { name: 'Short text' }),
    ).toBeEnabled()
  })

  it('summarises the form on the Settings screen', async () => {
    answerForm(draftFormDto)
    await renderBuilder(['events.create'], false, 'settings')

    const summary = await screen.findByRole('region', {
      name: 'Form settings',
    })
    expect(summary).toHaveTextContent('Hackathon registration')
    expect(summary).toHaveTextContent(`/f/${draftFormDto.slug}`)
    expect(
      within(summary).getByRole('button', { name: 'Edit settings' }),
    ).toBeVisible()
  })

  it('adds a number field with its limits', async () => {
    answerForm(draftFormDto)
    let sent: CreateFormFieldDto | undefined
    server.use(
      http.post(`${apiUrl}/v1/staff/form/field/create`, async ({ request }) => {
        sent = (await request.json()) as CreateFormFieldDto
        return HttpResponse.json(
          {
            data: {
              ...trackFieldDto,
              id: '6f1a2b3c-0000-4000-8000-000000000005',
              key: sent.key,
              label: sent.label,
              type: sent.type,
              options: null,
              settings: sent.settings ?? null,
              required: sent.required,
              helpText: null,
              position: 3,
            },
          },
          { status: 201, headers: corsHeaders },
        )
      }),
    )
    const user = userEvent.setup()
    await renderBuilder()

    await user.click(await screen.findByRole('button', { name: 'New field' }))
    await user.click(screen.getByRole('combobox', { name: 'Type' }))
    await user.click(await screen.findByRole('option', { name: 'Number' }))
    await user.type(screen.getByLabelText(/^Label/), 'Age')
    await user.type(screen.getByLabelText('Smallest'), '16')
    await user.type(screen.getByLabelText('Largest'), '60')
    await user.click(
      screen.getByRole('checkbox', { name: 'Whole numbers only' }),
    )
    await user.click(screen.getByRole('button', { name: 'Add field' }))

    expect(await screen.findByText('“Age” is added.')).toBeVisible()
    expect(sent).toMatchObject({
      type: 'number',
      key: 'age',
      settings: { min: 16, max: 60, integer: true },
    })
  })

  it('refuses limits that contradict each other before asking the API', async () => {
    answerForm(draftFormDto)
    let called = false
    server.use(
      http.post(`${apiUrl}/v1/staff/form/field/create`, () => {
        called = true
        return HttpResponse.json({}, { status: 500, headers: corsHeaders })
      }),
    )
    const user = userEvent.setup()
    await renderBuilder()

    await user.click(await screen.findByRole('button', { name: 'New field' }))
    await user.click(screen.getByRole('combobox', { name: 'Type' }))
    await user.click(await screen.findByRole('option', { name: 'Number' }))
    await user.type(screen.getByLabelText(/^Label/), 'Age')
    await user.type(screen.getByLabelText('Smallest'), '9')
    await user.type(screen.getByLabelText('Largest'), '1')
    await user.click(screen.getByRole('button', { name: 'Add field' }))

    expect(
      await screen.findByText('The minimum cannot be above the maximum.'),
    ).toBeVisible()
    expect(called).toBe(false)
  })

  it('shows no limits for a type that has none', async () => {
    answerForm(draftFormDto)
    const user = userEvent.setup()
    await renderBuilder()

    await user.click(await screen.findByRole('button', { name: 'New field' }))
    await user.click(screen.getByRole('combobox', { name: 'Type' }))
    await user.click(await screen.findByRole('option', { name: 'Web link' }))

    expect(screen.queryByText('Limits')).not.toBeInTheDocument()
  })

  it('adds a choice field with a key made from its label', async () => {
    answerForm(draftFormDto)
    let sent: CreateFormFieldDto | undefined
    server.use(
      http.post(`${apiUrl}/v1/staff/form/field/create`, async ({ request }) => {
        sent = (await request.json()) as CreateFormFieldDto
        return HttpResponse.json(
          {
            data: {
              ...trackFieldDto,
              id: '6f1a2b3c-0000-4000-8000-000000000003',
              key: sent.key,
              label: sent.label,
              type: sent.type,
              options: sent.options ?? null,
              required: sent.required,
              helpText: null,
              position: 3,
            },
          },
          { status: 201, headers: corsHeaders },
        )
      }),
    )
    const user = userEvent.setup()
    await renderBuilder()

    await user.click(await screen.findByRole('button', { name: 'New field' }))
    await user.click(screen.getByRole('combobox', { name: 'Type' }))
    await user.click(await screen.findByRole('option', { name: 'Dropdown' }))
    await user.type(screen.getByLabelText(/^Label/), 'T-shirt size')
    expect(screen.getByLabelText(/^Key/)).toHaveValue('t_shirt_size')

    // Two options are required for a choice field.
    await user.click(screen.getByRole('button', { name: 'Add field' }))
    expect(
      await screen.findByText('A choice field needs at least two options.'),
    ).toBeVisible()

    // A removed option takes only its own value with it.
    await user.click(screen.getByRole('button', { name: 'Add option' }))
    await user.type(screen.getByLabelText('Option 1'), 'XS')
    await user.type(screen.getByLabelText('Option 2'), 'M')
    await user.type(screen.getByLabelText('Option 3'), 'L')
    await user.click(screen.getByRole('button', { name: 'Remove option 1' }))
    expect(screen.getByLabelText('Option 1')).toHaveValue('M')
    expect(screen.getByLabelText('Option 1')).toHaveFocus()
    expect(screen.getByLabelText('Option 2')).toHaveValue('L')
    expect(screen.queryByLabelText('Option 3')).not.toBeInTheDocument()
    await user.click(
      within(screen.getByRole('region', { name: 'New field' })).getByRole(
        'button',
        { name: 'Add field' },
      ),
    )

    expect(await screen.findByText('“T-shirt size” is added.')).toBeVisible()
    expect(sent).toEqual({
      formId: draftFormDto.id,
      key: 't_shirt_size',
      type: 'dropdown',
      label: 'T-shirt size',
      helpText: null,
      required: false,
      options: ['M', 'L'],
    })
  })

  it('offers file upload only as a disabled type', async () => {
    answerForm(draftFormDto)
    const user = userEvent.setup()
    await renderBuilder()

    await user.click(await screen.findByRole('button', { name: 'New field' }))
    await user.click(screen.getByRole('combobox', { name: 'Type' }))
    expect(
      await screen.findByRole('option', { name: /File upload/ }),
    ).toHaveAttribute('aria-disabled', 'true')
  })

  it('offers the team field only on a registration form for participants', async () => {
    answerForm(draftFormDto)
    const user = userEvent.setup()
    await renderWithRouter(
      <FormBuilderPage
        eventId={eventDto.id}
        formId={draftFormDto.id}
        eventArchived={false}
        workflows={[{ ...workflows[0], forParticipants: true }]}
      />,
      { permissions: ['events.create'] },
    )

    await user.click(await screen.findByRole('button', { name: 'New field' }))
    await user.click(screen.getByRole('combobox', { name: 'Type' }))
    expect(
      await screen.findByRole('option', { name: 'Team (join or create)' }),
    ).not.toHaveAttribute('aria-disabled', 'true')
  })

  it('disables the team field when the workflow is not for participants', async () => {
    answerForm(draftFormDto)
    const user = userEvent.setup()
    await renderBuilder()

    await user.click(await screen.findByRole('button', { name: 'New field' }))
    await user.click(screen.getByRole('combobox', { name: 'Type' }))
    expect(
      await screen.findByRole('option', { name: /^Team \(join or create\)/ }),
    ).toHaveAttribute('aria-disabled', 'true')
  })

  it('warns that an open form is locked and offers no new field', async () => {
    answerForm({ ...draftFormDto, status: 'open', webhookLinked: true })
    await renderBuilder()

    expect(await screen.findByText('Registration is open')).toBeVisible()
    expect(
      screen.queryByRole('button', { name: 'New field' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /^Move / }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Close' })).toBeVisible()
  })

  it('shows why a form cannot open', async () => {
    answerForm(draftFormDto)
    server.use(
      http.post(`${apiUrl}/v1/staff/form/open/${draftFormDto.id}`, () =>
        HttpResponse.json(
          { statusCode: EnumFormStatusCodeError.webhookNotLinked },
          { status: 409, headers: corsHeaders },
        ),
      ),
    )
    const user = userEvent.setup()
    await renderBuilder()

    await user.click(await screen.findByRole('button', { name: 'Open' }))
    await user.click(
      await screen.findByRole('button', { name: 'Open the form' }),
    )
    expect(
      await screen.findByText(
        'Link the form’s MCID webhook before opening it.',
      ),
    ).toBeVisible()
  })

  it('links a webhook by hand with a masked secret', async () => {
    answerForm(draftFormDto)
    let sent: LinkWebhookDto | undefined
    server.use(
      http.post(
        `${apiUrl}/v1/staff/form/link-webhook/${draftFormDto.id}`,
        async ({ request }) => {
          sent = (await request.json()) as LinkWebhookDto
          const { fields: _fields, ...form } = draftFormDto
          return HttpResponse.json(
            { data: { ...form, webhookLinked: true } },
            { headers: corsHeaders },
          )
        },
      ),
    )
    const user = userEvent.setup()
    await renderBuilder(['events.create'], false, 'settings')

    await user.click(
      await screen.findByRole('button', { name: 'Link by hand' }),
    )
    const secret = screen.getByLabelText(/^Signing secret/)
    expect(secret).toHaveAttribute('type', 'password')
    await user.type(screen.getByLabelText(/^Webhook id/), 'wh_123')
    await user.type(secret, 'fake-secret-for-tests')
    await user.click(screen.getByRole('button', { name: 'Link webhook' }))

    expect(await screen.findByText('The webhook is linked.')).toBeVisible()
    expect(sent).toEqual({
      webhookId: 'wh_123',
      signingSecret: 'fake-secret-for-tests',
    })
  })

  it('tells HR to link by hand when MCID cannot create webhooks yet', async () => {
    answerForm(draftFormDto)
    server.use(
      http.post(`${apiUrl}/v1/staff/form/sync-webhook/${draftFormDto.id}`, () =>
        HttpResponse.json(
          { statusCode: EnumFormStatusCodeError.webhookSyncUnavailable },
          { status: 503, headers: corsHeaders },
        ),
      ),
    )
    const user = userEvent.setup()
    await renderBuilder(['events.create'], false, 'settings')

    // The webhook is created by opening the form; its manual tools are tucked under "Advanced".
    await user.click(await screen.findByText('Advanced: MCID webhook'))
    await user.click(
      await screen.findByRole('button', { name: 'Sync with MCID' }),
    )
    expect(
      await screen.findByText('Link the webhook by hand for now'),
    ).toBeVisible()
  })

  it('shows the form URL from the start, even while the form is a draft', async () => {
    answerForm(draftFormDto)
    await renderBuilder(['events.create'], false, 'settings')

    const panel = await screen.findByRole('region', { name: 'Form URL' })
    expect(panel).toHaveTextContent('It accepts answers once the form is open.')
    expect(panel).toHaveTextContent(
      `/v1/public/submission/submit/${draftFormDto.slug}`,
    )
  })

  it('links an open form to its public page, even for a read-only member', async () => {
    answerForm({ ...draftFormDto, status: 'open' })
    await renderBuilder(['events.review'])

    const link = await screen.findByRole('link', { name: 'Open public form' })
    expect(link).toHaveAttribute('href', '/f/hackathon-2026')
    expect(link).toHaveAttribute('target', '_blank')
    expect(screen.getByRole('button', { name: 'Copy link' })).toBeVisible()
  })

  it('has no public link while the form is a draft', async () => {
    answerForm(draftFormDto)
    await renderBuilder()

    await screen.findByRole('region', { name: 'Fields' })
    expect(
      screen.queryByRole('link', { name: 'Open public form' }),
    ).not.toBeInTheDocument()
  })
})
