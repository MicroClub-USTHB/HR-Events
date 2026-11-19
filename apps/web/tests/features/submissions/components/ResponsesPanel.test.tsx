import { useState } from 'react'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import type { EventPermission } from '@hr-event/contracts'
import { ResponsesPanel } from '@/features/submissions'
import type {
  SubmissionFilters,
  SubmissionOption,
} from '@/features/submissions'
import { apiUrl, corsHeaders } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const formId = '5e0a1b2c-0000-4000-8000-000000000001'
const saraId = '5d2e1c3b-0000-4000-8000-000000000002'
const olderId = '0a1b2c3d-0000-4000-8000-000000000003'
const eventPersonId = 'b7c1a1b2-0000-4000-8000-000000000004'
const teamId = '3f2a6c1e-5b7d-4e9f-8a0b-1c2d3e4f5a61'

const fields = [
  { key: 'name', label: 'Your name' },
  { key: 'motivation', label: 'Why us?' },
]

const teams: SubmissionOption[] = [{ id: teamId, name: 'Les Codeurs' }]

const saraSubmission = {
  id: saraId,
  formId,
  receivedAt: '2026-11-20T09:58:00.000Z',
  isCurrent: true,
  submitterEmail: 'sara@example.com',
  submitterDiscordId: null,
  unlinkedReason: null,
  person: {
    id: '55e0a1b2-0000-4000-8000-000000000005',
    name: 'Sara B.',
    email: 'sara@example.com',
    discordId: '123456789012345678',
  },
  eventPerson: {
    id: eventPersonId,
    stageName: 'Screening',
    teamName: 'Les Codeurs',
  },
  preview: {
    name: 'Sara B.',
    motivation:
      'I want to build things with people who care about the club as much as I do.',
  },
  createdAt: '2026-11-20T09:58:00.000Z',
  updatedAt: '2026-11-20T09:58:00.000Z',
}

const unlinkedSubmission = {
  id: olderId,
  formId,
  receivedAt: '2026-11-10T08:00:00.000Z',
  isCurrent: false,
  submitterEmail: 'ghost@example.com',
  submitterDiscordId: null,
  unlinkedReason: 'No person matched this email.',
  person: null,
  eventPerson: null,
  preview: {},
  createdAt: '2026-11-10T08:00:00.000Z',
  updatedAt: '2026-11-10T08:00:00.000Z',
}

const saraDetail = {
  id: saraId,
  formId,
  mcidSubmissionId: 'mcid-1',
  clientRef: 'ref-1',
  receivedAt: '2026-11-20T09:58:00.000Z',
  ingestedAt: '2026-11-20T10:00:00.000Z',
  submitterEmail: 'sara@example.com',
  submitterDiscordId: null,
  eventPersonId,
  isCurrent: true,
  unlinkedReason: null,
  person: saraSubmission.person,
  eventPerson: {
    ...saraSubmission.eventPerson,
    stageId: '6b1f0b0e-2a56-4a54-9b0f-0c1d9f3a7a10',
    teamId,
  },
  answers: [
    {
      id: 'a1',
      fieldKey: 'name',
      label: 'Your name',
      type: 'short_text',
      value: 'Sara B.',
    },
    {
      id: 'a2',
      fieldKey: 'motivation',
      label: 'Why us?',
      type: 'long_text',
      value:
        'I want to build things with people who care about the club as much as I do.',
    },
  ],
  history: [
    {
      id: saraId,
      receivedAt: '2026-11-20T09:58:00.000Z',
      isCurrent: true,
      mcidSubmissionId: 'mcid-1',
    },
    {
      id: olderId,
      receivedAt: '2026-11-10T08:00:00.000Z',
      isCurrent: false,
      mcidSubmissionId: 'mcid-0',
    },
  ],
  createdAt: '2026-11-20T09:58:00.000Z',
  updatedAt: '2026-11-20T09:58:00.000Z',
}

function answerList(items: unknown[], total = items.length) {
  server.use(
    http.get(`${apiUrl}/v1/staff/submission/list`, () =>
      HttpResponse.json(
        { data: items, total, page: 1, pageSize: 20 },
        { headers: corsHeaders },
      ),
    ),
  )
}

function answerDetail(detail: unknown) {
  server.use(
    http.get(`${apiUrl}/v1/staff/submission/get/${saraId}`, () =>
      HttpResponse.json({ data: detail }, { headers: corsHeaders }),
    ),
  )
}

// The panel is controlled: the harness plays the route (it owns the filters, the drawer and the grouping).
function Harness({
  initialFilters,
  onChange,
  initialGrouped = false,
}: {
  initialFilters: SubmissionFilters
  onChange?: (filters: SubmissionFilters) => void
  initialGrouped?: boolean
}) {
  const [filters, setFilters] = useState(initialFilters)
  const [openId, setOpenId] = useState<string>()
  const [grouped, setGrouped] = useState(initialGrouped)

  return (
    <ResponsesPanel
      formId={formId}
      formName="Call for volunteers"
      fields={fields}
      teams={teams}
      teamsFailed={false}
      stages={[{ id: 'stage-1', name: 'Screening' }]}
      stagesFailed={false}
      filters={filters}
      onFiltersChange={(next) => {
        setFilters(next)
        onChange?.(next)
      }}
      openSubmissionId={openId}
      onOpenSubmission={setOpenId}
      groupByTeam={grouped}
      onGroupByTeamChange={setGrouped}
    />
  )
}

async function renderPanel({
  permissions = ['events.responses.read'],
  filters = { page: 1, pageSize: 20 },
  grouped = false,
  onChange,
}: {
  permissions?: EventPermission[]
  filters?: SubmissionFilters
  grouped?: boolean
  onChange?: (filters: SubmissionFilters) => void
} = {}) {
  await renderWithRouter(
    <Harness
      initialFilters={filters}
      initialGrouped={grouped}
      onChange={onChange}
    />,
    { permissions },
  )
}

describe('ResponsesPanel list', () => {
  it('lists the responses with their answers, stage, team and received time', async () => {
    answerList([saraSubmission, unlinkedSubmission])
    await renderPanel()

    const sara = await screen.findByRole('row', { name: /Sara B\./ })
    expect(within(sara).getByText('sara@example.com')).toBeVisible()
    expect(within(sara).getByText('Screening')).toBeVisible()
    expect(within(sara).getByText('Les Codeurs')).toBeVisible()
    expect(within(sara).getByText(/20 Nov 2026/)).toBeVisible()
    expect(within(sara).getByText('Current')).toBeVisible()

    const unlinked = screen.getByRole('row', { name: /ghost@example\.com/ })
    expect(within(unlinked).getByText('No team')).toBeVisible()
    // The two empty answer columns and the missing stage.
    expect(within(unlinked).getAllByText('—').length).toBeGreaterThan(0)
    expect(screen.getByText('Page 1 of 1 · 2 responses')).toBeVisible()
  })

  it('shows the empty state when nobody has answered', async () => {
    answerList([])
    await renderPanel()

    expect(await screen.findByText('No responses yet')).toBeVisible()
  })

  it('offers to clear the filters when nobody matches them', async () => {
    answerList([])
    const onChange = vi.fn()
    await renderPanel({
      filters: { page: 1, pageSize: 20, search: 'zzz' },
      onChange,
    })

    await userEvent.click(
      await screen.findByRole('button', { name: 'Clear filters' }),
    )
    expect(onChange).toHaveBeenCalledWith({ page: 1, pageSize: 20 })
  })

  it('asks for a new search from page 1', async () => {
    answerList([saraSubmission])
    const onChange = vi.fn()
    await renderPanel({ filters: { page: 3, pageSize: 20 }, onChange })

    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Search' }),
      'sara',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Search' }))

    expect(onChange).toHaveBeenLastCalledWith({
      page: 1,
      pageSize: 20,
      search: 'sara',
    })
  })

  it('asks for the current submissions only', async () => {
    answerList([saraSubmission])
    const onChange = vi.fn()
    await renderPanel({ onChange })

    await userEvent.click(screen.getByRole('button', { name: 'Current only' }))
    expect(onChange).toHaveBeenLastCalledWith({
      page: 1,
      pageSize: 20,
      current: true,
    })
  })

  it('asks for the unlinked submissions only', async () => {
    answerList([saraSubmission])
    const onChange = vi.fn()
    await renderPanel({ onChange })

    await userEvent.click(screen.getByRole('combobox', { name: 'Person link' }))
    await userEvent.click(
      await screen.findByRole('option', { name: 'Unlinked only' }),
    )
    expect(onChange).toHaveBeenLastCalledWith({
      page: 1,
      pageSize: 20,
      linked: false,
    })
  })

  it('asks for one team', async () => {
    answerList([saraSubmission])
    const onChange = vi.fn()
    await renderPanel({ onChange })

    await userEvent.click(screen.getByRole('combobox', { name: 'Team' }))
    await userEvent.click(
      await screen.findByRole('option', { name: 'Les Codeurs' }),
    )
    expect(onChange).toHaveBeenLastCalledWith({
      page: 1,
      pageSize: 20,
      teamId,
    })
  })

  it('shows an error with a retry', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/submission/list`, () =>
        HttpResponse.json(
          { statusCode: 50000 },
          { status: 500, headers: corsHeaders },
        ),
      ),
    )
    await renderPanel()

    expect(
      await screen.findByText('The responses could not be loaded'),
    ).toBeVisible()
    answerList([saraSubmission])
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByRole('row', { name: /Sara B\./ })).toBeVisible()
  })

  it('groups the rows under a team heading', async () => {
    answerList([saraSubmission, unlinkedSubmission])
    await renderPanel()

    await screen.findByRole('row', { name: /Sara B\./ })
    await userEvent.click(screen.getByRole('button', { name: 'Group by team' }))

    expect(
      await screen.findByRole('rowheader', { name: 'Les Codeurs' }),
    ).toBeVisible()
    expect(screen.getByRole('rowheader', { name: 'No team' })).toBeVisible()
  })
})

describe('ResponsesPanel drawer', () => {
  it('opens one response with every answer and the person history', async () => {
    answerList([saraSubmission, unlinkedSubmission])
    answerDetail(saraDetail)
    await renderPanel()

    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Open the response from Sara B.',
      }),
    )

    const drawer = await screen.findByRole('dialog', { name: 'Sara B.' })
    expect(await within(drawer).findByText('Why us?')).toBeVisible()
    expect(
      within(drawer).getByText(
        'I want to build things with people who care about the club as much as I do.',
      ),
    ).toBeVisible()
    expect(within(drawer).getByText('Submissions by this person')).toBeVisible()
    expect(
      within(drawer).getByRole('button', { name: /10 Nov 2026/ }),
    ).toBeVisible()
    // The open one says so to screen readers too, with the current badge in its name.
    expect(
      within(drawer).getByRole('button', {
        name: /20 Nov 2026.*Current.*Open/,
      }),
    ).toHaveAttribute('aria-current', 'true')
  })

  it('does not show a response of another form under this one', async () => {
    answerList([saraSubmission])
    answerDetail({
      ...saraDetail,
      formId: '5e0a1b2c-0000-4000-8000-0000000000ff',
    })
    await renderPanel()

    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Open the response from Sara B.',
      }),
    )

    const drawer = await screen.findByRole('dialog')
    expect(
      await within(drawer).findByText('This response is not in this form'),
    ).toBeVisible()
    expect(within(drawer).queryByText('Why us?')).not.toBeInTheDocument()
  })

  it('says why a response is not linked to a person', async () => {
    answerList([unlinkedSubmission])
    server.use(
      http.get(`${apiUrl}/v1/staff/submission/get/${olderId}`, () =>
        HttpResponse.json(
          {
            data: {
              ...saraDetail,
              id: olderId,
              person: null,
              eventPerson: null,
              eventPersonId: null,
              isCurrent: false,
              submitterEmail: 'ghost@example.com',
              unlinkedReason: 'No person matched this email.',
              answers: [],
              history: [
                {
                  id: olderId,
                  receivedAt: '2026-11-10T08:00:00.000Z',
                  isCurrent: false,
                  mcidSubmissionId: 'mcid-0',
                },
              ],
            },
          },
          { headers: corsHeaders },
        ),
      ),
    )
    await renderPanel()

    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Open the response from ghost@example.com',
      }),
    )

    const drawer = await screen.findByRole('dialog', {
      name: 'ghost@example.com',
    })
    expect(within(drawer).getByText('Not linked to a person')).toBeVisible()
    expect(
      within(drawer).getByText('No person matched this email.'),
    ).toBeVisible()
    expect(
      within(drawer).getByText('This response holds no answer.'),
    ).toBeVisible()
  })
})

describe('ResponsesPanel permission', () => {
  it('hides every answer without events.responses.read', async () => {
    let requested = false
    server.use(
      http.get(`${apiUrl}/v1/staff/submission/list`, () => {
        requested = true
        return HttpResponse.json(
          { data: [saraSubmission], total: 1, page: 1, pageSize: 20 },
          { headers: corsHeaders },
        )
      }),
    )
    await renderPanel({ permissions: ['events.create'] })

    expect(
      await screen.findByText('You cannot read this form’s responses'),
    ).toBeVisible()
    expect(screen.queryByText('Sara B.')).not.toBeInTheDocument()
    await waitFor(() => expect(requested).toBe(false))
  })
})
