import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse, type JsonBodyType } from 'msw'
import type { PublicFormDto } from '@hr-event/contracts'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { PublicFormPage } from '@/features/public-form'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { apiUrl, corsHeaders } from '../../../mocks/handlers'
import { publicFormDto, publicFormFieldDtos } from '../../../mocks/public-form'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const formPath = `${apiUrl}/v1/public/form/get/${publicFormDto.slug}`
const submitPath = `${apiUrl}/v1/public/submission/submit/${publicFormDto.slug}`

function serveForm(dto: PublicFormDto = publicFormDto) {
  server.use(
    http.get(formPath, () =>
      HttpResponse.json({ data: dto }, { headers: corsHeaders }),
    ),
  )
}

function failForm(status: number, body: JsonBodyType = { message: 'Failed' }) {
  server.use(
    http.get(formPath, () =>
      HttpResponse.json(body, { status, headers: corsHeaders }),
    ),
  )
}

const renderPage = () =>
  renderWithRouter(<PublicFormPage slug={publicFormDto.slug} />)

async function fillRequiredAnswers(user: ReturnType<typeof userEvent.setup>) {
  await user.type(
    await screen.findByLabelText(/Discord ID/),
    '123456789012345678',
  )
  await user.type(screen.getByLabelText(/^Name/), 'Sara B.')
  await user.type(screen.getByLabelText(/^Email/), 'sara@example.com')
  await user.click(screen.getByRole('radio', { name: 'AI' }))
}

describe('PublicFormPage', () => {
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  it('renders a labelled field for every type', async () => {
    serveForm()
    await renderPage()

    expect(
      await screen.findByRole('heading', { name: 'Hackathon registration' }),
    ).toBeVisible()
    expect(screen.getByLabelText(/Discord ID/)).toBeVisible()
    expect(screen.getByLabelText(/^Name/)).toBeVisible()
    expect(screen.getByLabelText(/^Email/)).toBeVisible()
    expect(screen.getByLabelText(/^About you/)).toBeVisible()
    expect(screen.getByRole('radio', { name: 'Web' })).toBeVisible()
    expect(screen.getByRole('checkbox', { name: 'React' })).toBeVisible()
    expect(
      screen.getByRole('button', { name: 'Send my answers' }),
    ).toBeVisible()
  })

  it('announces every missing required field and focuses the summary', async () => {
    serveForm()
    const user = userEvent.setup()
    await renderPage()

    await user.click(
      await screen.findByRole('button', { name: 'Send my answers' }),
    )

    const summary = screen.getByRole('alert', {
      name: 'Check the highlighted fields',
    })
    expect(summary).toHaveFocus()
    expect(summary).toHaveTextContent('Discord ID: Discord ID is required.')
    expect(screen.getByText('Name is required.')).toBeVisible()
    expect(screen.getByText('Track is required.')).toBeVisible()
  })

  it('shows the confirmation once the API stores the registration', async () => {
    serveForm()
    let sent: unknown
    server.use(
      http.post(submitPath, async ({ request }) => {
        sent = await request.json()
        return HttpResponse.json(
          { data: { received: true } },
          { status: 202, headers: corsHeaders },
        )
      }),
    )
    const user = userEvent.setup()
    await renderPage()

    await fillRequiredAnswers(user)
    await user.click(screen.getByRole('button', { name: 'Send my answers' }))

    expect(
      await screen.findByRole('heading', {
        name: 'Your answers were received',
      }),
    ).toBeVisible()
    expect(sent).toEqual({
      answers: {
        discord_id: '123456789012345678',
        name: 'Sara B.',
        email: 'sara@example.com',
        track: 'AI',
        workshops: [],
        phone: '',
        bio: '',
        level: '',
      },
    })
  })

  describe('richer fields', () => {
    const richForm: PublicFormDto = {
      ...publicFormDto,
      fields: [
        ...publicFormFieldDtos,
        {
          id: '9c1e2f3a-0000-4000-8000-000000000020',
          key: 'age',
          type: 'number',
          label: 'Age',
          helpText: null,
          required: true,
          options: null,
          settings: { min: 16, max: 60, integer: true },
          position: 20,
        },
        {
          id: '9c1e2f3a-0000-4000-8000-000000000021',
          key: 'birthday',
          type: 'date',
          label: 'Birthday',
          helpText: null,
          required: false,
          options: null,
          settings: { max: '2026-12-31' },
          position: 21,
        },
        {
          id: '9c1e2f3a-0000-4000-8000-000000000022',
          key: 'portfolio',
          type: 'url',
          label: 'Portfolio',
          helpText: null,
          required: false,
          options: null,
          settings: null,
          position: 22,
        },
        {
          id: '9c1e2f3a-0000-4000-8000-000000000023',
          key: 'rules',
          type: 'yes_no',
          label: 'I accept the rules',
          helpText: null,
          required: true,
          options: null,
          settings: null,
          position: 23,
        },
      ],
    }

    it('gives each type its own control, with the limits on the control', async () => {
      serveForm(richForm)
      await renderPage()

      const age = await screen.findByLabelText(/^Age/)
      expect(age).toHaveAttribute('type', 'number')
      expect(age).toHaveAttribute('min', '16')
      expect(age).toHaveAttribute('max', '60')
      expect(age).toHaveAttribute('step', '1')
      expect(screen.getByLabelText(/^Birthday/)).toHaveAttribute('type', 'date')
      expect(screen.getByLabelText(/^Birthday/)).toHaveAttribute(
        'max',
        '2026-12-31',
      )
      expect(screen.getByLabelText(/^Portfolio/)).toHaveAttribute('type', 'url')
      expect(
        screen.getByRole('checkbox', { name: /I accept the rules/ }),
      ).not.toBeChecked()
    })

    it('refuses a number outside its bounds and an unticked required box', async () => {
      serveForm(richForm)
      const user = userEvent.setup()
      await renderPage()

      await fillRequiredAnswers(user)
      await user.type(screen.getByLabelText(/^Age/), '12')
      await user.click(screen.getByRole('button', { name: 'Send my answers' }))

      expect(await screen.findByText('Enter at least 16.')).toBeVisible()
      expect(
        screen.getByText('I accept the rules must be accepted.'),
      ).toBeVisible()
    })

    it('sends a number and a boolean, not text', async () => {
      serveForm(richForm)
      let sent: { answers: Record<string, unknown> } | undefined
      server.use(
        http.post(submitPath, async ({ request }) => {
          sent = (await request.json()) as typeof sent
          return HttpResponse.json(
            { data: { received: true } },
            { status: 202, headers: corsHeaders },
          )
        }),
      )
      const user = userEvent.setup()
      await renderPage()

      await fillRequiredAnswers(user)
      await user.type(screen.getByLabelText(/^Age/), '21')
      await user.type(screen.getByLabelText(/^Portfolio/), 'https://sara.dev')
      await user.click(
        screen.getByRole('checkbox', { name: /I accept the rules/ }),
      )
      await user.click(screen.getByRole('button', { name: 'Send my answers' }))

      expect(
        await screen.findByRole('heading', {
          name: 'Your answers were received',
        }),
      ).toBeVisible()
      expect(sent?.answers).toMatchObject({
        age: 21,
        birthday: '',
        portfolio: 'https://sara.dev',
        rules: true,
      })
    })
  })

  describe('team field', () => {
    const withTeam = (options: string[]): PublicFormDto => ({
      ...publicFormDto,
      fields: [
        ...publicFormFieldDtos,
        {
          id: '9c1e2f3a-0000-4000-8000-000000000009',
          key: 'team',
          type: 'team',
          label: 'Team',
          helpText: null,
          settings: null,
          required: true,
          options,
          position: 9,
        },
      ],
    })

    function captureSubmit() {
      const sent: { answers?: Record<string, unknown> } = {}
      server.use(
        http.post(submitPath, async ({ request }) => {
          Object.assign(sent, await request.json())
          return HttpResponse.json(
            { data: { received: true } },
            { status: 202, headers: corsHeaders },
          )
        }),
      )
      return sent
    }

    it("joins one of the event's teams", async () => {
      serveForm(withTeam(['Robo', 'Bits']))
      const sent = captureSubmit()
      const user = userEvent.setup()
      await renderPage()

      await fillRequiredAnswers(user)
      await user.click(screen.getByRole('combobox', { name: /^Team/ }))
      await user.click(await screen.findByRole('option', { name: 'Bits' }))
      await user.click(screen.getByRole('button', { name: 'Send my answers' }))

      expect(
        await screen.findByRole('heading', {
          name: 'Your answers were received',
        }),
      ).toBeVisible()
      expect(sent.answers?.team).toBe('Bits')
    })

    it('names a new team', async () => {
      serveForm(withTeam(['Robo']))
      const sent = captureSubmit()
      const user = userEvent.setup()
      await renderPage()

      await fillRequiredAnswers(user)
      await user.click(screen.getByRole('combobox', { name: /^Team/ }))
      await user.click(
        await screen.findByRole('option', { name: 'Create a new team' }),
      )
      await user.type(screen.getByLabelText(/New team name/), 'Night Owls')
      await user.click(screen.getByRole('button', { name: 'Send my answers' }))

      await screen.findByRole('heading', { name: 'Your answers were received' })
      expect(sent.answers?.team).toBe('Night Owls')
    })

    // HR approves a team before the list shows it, so a teammate may not find it there yet (#153).
    it('tells a registrant whose team is not listed to type its name', async () => {
      serveForm(withTeam(['Robo']))
      const user = userEvent.setup()
      await renderPage()

      await user.click(await screen.findByRole('combobox', { name: /^Team/ }))
      await user.click(
        await screen.findByRole('option', { name: 'Create a new team' }),
      )

      expect(
        screen.getByLabelText(/New team name/),
      ).toHaveAccessibleDescription(
        'Teammate already signed up? Type the team name they gave to join them.',
      )
    })

    it('asks for a team name when the event has no team yet', async () => {
      serveForm(withTeam([]))
      const user = userEvent.setup()
      await renderPage()

      expect(await screen.findByLabelText(/New team name/)).toBeVisible()
      expect(
        screen.queryByRole('combobox', { name: /^Team/ }),
      ).not.toBeInTheDocument()

      await fillRequiredAnswers(user)
      await user.click(screen.getByRole('button', { name: 'Send my answers' }))
      expect(await screen.findAllByText('Team is required.')).not.toHaveLength(
        0,
      )
    })
  })

  it('shows every field error the API returns inline and in the summary', async () => {
    serveForm()
    server.use(
      http.post(submitPath, () =>
        HttpResponse.json(
          {
            statusCode: 51501,
            message: 'Registration form validation failed',
            metadata: {
              errors: [
                { field: 'email', message: 'Email is already registered' },
                { field: 'name', message: 'Name is taken' },
              ],
            },
          },
          { status: 422, headers: corsHeaders },
        ),
      ),
    )
    const user = userEvent.setup()
    await renderPage()

    await fillRequiredAnswers(user)
    await user.click(screen.getByRole('button', { name: 'Send my answers' }))

    const summary = await screen.findByRole('alert', {
      name: 'Check the highlighted fields',
    })
    expect(summary).toHaveTextContent('Email: Email is already registered')
    expect(summary).toHaveTextContent('Name: Name is taken')
    expect(screen.getByText('Email is already registered')).toBeVisible()
    expect(screen.getByText('Name is taken')).toBeVisible()
  })

  it('shows the rate-limited page when the submit is refused', async () => {
    serveForm()
    server.use(
      http.post(submitPath, () =>
        HttpResponse.json(
          { message: 'Too many requests' },
          { status: 429, headers: corsHeaders },
        ),
      ),
    )
    const user = userEvent.setup()
    await renderPage()

    await fillRequiredAnswers(user)
    await user.click(screen.getByRole('button', { name: 'Send my answers' }))

    expect(
      await screen.findByRole('heading', { name: 'Too many attempts' }),
    ).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(
      screen.getByRole('heading', { name: 'Hackathon registration' }),
    ).toBeVisible()
  })

  it('shows the closed page for a form that no longer accepts answers', async () => {
    failForm(410, { statusCode: 51415, message: 'Form is closed' })
    await renderPage()

    expect(
      await screen.findByRole('heading', { name: 'This form is closed' }),
    ).toBeVisible()
    expect(
      screen.queryByRole('button', { name: 'Try again' }),
    ).not.toBeInTheDocument()
  })

  it('shows not found for an unknown link', async () => {
    failForm(404, { statusCode: 51400, message: 'Form not found' })
    await renderPage()

    expect(
      await screen.findByRole('heading', { name: 'This link is not a form' }),
    ).toBeVisible()
  })

  it('shows the rate-limited page when the definition is refused', async () => {
    failForm(429, { statusCode: 800, message: 'Too many requests' })
    await renderPage()

    expect(
      await screen.findByRole('heading', { name: 'Too many attempts' }),
    ).toBeVisible()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeVisible()
  })

  it('offers a retry after a server error', async () => {
    let calls = 0
    server.use(
      http.get(formPath, () => {
        calls += 1
        return calls === 1
          ? HttpResponse.json(
              { message: 'Internal server error' },
              { status: 500, headers: corsHeaders },
            )
          : HttpResponse.json({ data: publicFormDto }, { headers: corsHeaders })
      }),
    )
    const user = userEvent.setup()
    await renderPage()

    expect(
      await screen.findByRole('heading', {
        name: 'The form could not be loaded',
      }),
    ).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(
      await screen.findByRole('heading', { name: 'Hackathon registration' }),
    ).toBeVisible()
    expect(calls).toBe(2)
  })
})
