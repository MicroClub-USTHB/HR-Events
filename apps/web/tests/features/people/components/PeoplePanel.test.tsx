import type { ReactNode } from 'react'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { useState } from 'react'
import type { EventPermission, EventPersonDto } from '@hr-event/contracts'
import { describe, expect, it, vi } from 'vitest'
import { PeoplePanel } from '@/features/people'
import type { PeopleFilters } from '@/features/people'
import {
  apiUrl,
  corsHeaders,
  eventDto,
  juryTypeDto,
  mismatchDto,
  participantPersonDto,
  participantTypeDto,
  secondTeamDto,
  staffPersonDto,
  staffTypeDto,
  teamDto,
} from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const teams = [teamDto, secondTeamDto].map(({ id, name }) => ({ id, name }))
const personTypes = [staffTypeDto, participantTypeDto, juryTypeDto].map(
  ({ id, name }) => ({ id, name }),
)

function answerPeople(people: EventPersonDto[], total = people.length) {
  server.use(
    http.get(`${apiUrl}/v1/staff/person/list`, () =>
      HttpResponse.json(
        { data: people, total, page: 1, pageSize: 20 },
        { headers: corsHeaders },
      ),
    ),
  )
}

async function renderPanel({
  permissions = ['events.create'],
  eventArchived = false,
  filters = { page: 1, pageSize: 20 },
  openPersonId,
  personExtra,
}: {
  permissions?: EventPermission[]
  eventArchived?: boolean
  filters?: PeopleFilters
  openPersonId?: string
  personExtra?: (person: {
    id: string
    sourceSubmissionId: string | null
  }) => ReactNode
} = {}) {
  const onFiltersChange = vi.fn()
  const onClosePerson = vi.fn()
  await renderWithRouter(
    <PeoplePanel
      eventId={eventDto.id}
      eventArchived={eventArchived}
      filters={filters}
      onFiltersChange={onFiltersChange}
      openPersonId={openPersonId}
      onClosePerson={onClosePerson}
      mismatchPage={1}
      onMismatchPageChange={vi.fn()}
      teams={teams}
      teamsFailed={false}
      personTypes={personTypes}
      personTypesFailed={false}
      personExtra={personExtra}
    />,
    { permissions },
  )
  return { onFiltersChange, onClosePerson }
}

describe('PeoplePanel list', () => {
  it('lists the people with their type and team names', async () => {
    await renderPanel()

    const amina = await screen.findByRole('row', { name: /Amina K\./ })
    expect(within(amina).getByText('participant')).toBeVisible()
    expect(within(amina).getByText('Team Alpha')).toBeVisible()
    const yanis = screen.getByRole('row', { name: /Yanis R\./ })
    expect(within(yanis).getByText('staff')).toBeVisible()
    expect(within(yanis).getByText('No team')).toBeVisible()
    expect(screen.getByText('Page 1 of 1 · 2 people')).toBeVisible()
  })

  it('sends the filters to the API', async () => {
    let url: URL | undefined
    server.use(
      http.get(`${apiUrl}/v1/staff/person/list`, ({ request }) => {
        url = new URL(request.url)
        return HttpResponse.json(
          { data: [participantPersonDto], total: 1, page: 1, pageSize: 20 },
          { headers: corsHeaders },
        )
      }),
    )
    await renderPanel({
      filters: {
        page: 1,
        pageSize: 20,
        search: 'amina',
        teamId: teamDto.id,
        personTypeId: participantTypeDto.id,
      },
    })

    await screen.findByText('Amina K.')
    expect(Object.fromEntries(url?.searchParams ?? [])).toEqual({
      eventId: eventDto.id,
      page: '1',
      pageSize: '20',
      search: 'amina',
      teamId: teamDto.id,
      personTypeId: participantTypeDto.id,
    })
  })

  it('asks for a new search from page 1', async () => {
    const { onFiltersChange } = await renderPanel({
      filters: { page: 3, pageSize: 20 },
    })

    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Search' }),
      'amina',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Search' }))
    expect(onFiltersChange).toHaveBeenLastCalledWith({
      page: 1,
      pageSize: 20,
      search: 'amina',
    })
  })

  it('asks for a team filter', async () => {
    const { onFiltersChange } = await renderPanel()

    await userEvent.click(screen.getByRole('combobox', { name: 'Team' }))
    await userEvent.click(
      await screen.findByRole('option', { name: 'Byte Busters' }),
    )
    expect(onFiltersChange).toHaveBeenLastCalledWith({
      page: 1,
      pageSize: 20,
      teamId: secondTeamDto.id,
    })
  })

  it('shows the empty state when nobody has joined', async () => {
    answerPeople([])
    await renderPanel()

    expect(
      await screen.findByText('Nobody has joined this event yet'),
    ).toBeVisible()
  })

  it('offers to clear the filters when nobody matches them', async () => {
    answerPeople([])
    const { onFiltersChange } = await renderPanel({
      filters: { page: 1, pageSize: 20, search: 'zzz' },
    })

    await userEvent.click(
      await screen.findByRole('button', { name: 'Clear filters' }),
    )
    expect(onFiltersChange).toHaveBeenCalledWith({ page: 1, pageSize: 20 })
  })

  it('shows an error with a retry', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/person/list`, () =>
        HttpResponse.json(
          { statusCode: 50000 },
          { status: 500, headers: corsHeaders },
        ),
      ),
    )
    await renderPanel()

    expect(
      await screen.findByText('The people could not be loaded'),
    ).toBeVisible()
    answerPeople([participantPersonDto])
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('Amina K.')).toBeVisible()
  })
})

describe('PeoplePanel drawer', () => {
  it('shows the open person, never any form answer', async () => {
    await renderPanel({ openPersonId: staffPersonDto.eventPersonId })

    const drawer = await screen.findByRole('dialog', { name: 'Yanis R.' })
    expect(within(drawer).getByText('yanis@example.com')).toBeVisible()
    expect(within(drawer).getByText('345678901234567890')).toBeVisible()
    expect(within(drawer).getByText('Micro Club')).toBeVisible()
    expect(within(drawer).getByText('+213 555 00 00 00')).toBeVisible()
    expect(
      within(drawer).getByText('Only participants can be in a team.'),
    ).toBeVisible()
    // A staff member is never in a team, so there is nothing to pick.
    expect(
      within(drawer).queryByRole('combobox', { name: 'Team' }),
    ).not.toBeInTheDocument()
  })

  it('shows what the route composes under the person, for that person', async () => {
    await renderPanel({
      openPersonId: staffPersonDto.eventPersonId,
      personExtra: ({ id }) => <p>History of {id}</p>,
    })

    const drawer = await screen.findByRole('dialog', { name: 'Yanis R.' })
    expect(
      within(drawer).getByText(`History of ${staffPersonDto.eventPersonId}`),
    ).toBeVisible()
  })

  it('takes a participant out of their team and keeps them listed', async () => {
    let body: unknown
    server.use(
      http.put(
        `${apiUrl}/v1/staff/person/assign-team/:id`,
        async ({ request }) => {
          body = await request.json()
          return HttpResponse.json(
            { data: { ...participantPersonDto, teamId: null } },
            { headers: corsHeaders },
          )
        },
      ),
    )
    await renderPanel({ openPersonId: participantPersonDto.eventPersonId })

    const drawer = await screen.findByRole('dialog', { name: 'Amina K.' })
    // The list refreshes after the change; it now answers with no team.
    answerPeople([{ ...participantPersonDto, teamId: null }, staffPersonDto])
    await userEvent.click(
      within(drawer).getByRole('combobox', { name: 'Team' }),
    )
    await userEvent.click(
      await screen.findByRole('option', { name: 'No team' }),
    )

    expect(
      await screen.findByText('“Amina K.” is no longer in a team.'),
    ).toBeVisible()
    expect(body).toEqual({ teamId: null })
    // The open drawer hides the page from assistive tech, hence `hidden`.
    await waitFor(() =>
      expect(
        within(
          screen.getByRole('row', { name: /Amina K\./, hidden: true }),
        ).getByText('No team'),
      ).toBeInTheDocument(),
    )
  })

  it('shows a team refusal next to the select', async () => {
    server.use(
      http.put(`${apiUrl}/v1/staff/person/assign-team/:id`, () =>
        HttpResponse.json(
          { statusCode: 51102 },
          { status: 409, headers: corsHeaders },
        ),
      ),
    )
    await renderPanel({ openPersonId: participantPersonDto.eventPersonId })

    const drawer = await screen.findByRole('dialog', { name: 'Amina K.' })
    await userEvent.click(
      within(drawer).getByRole('combobox', { name: 'Team' }),
    )
    await userEvent.click(
      await screen.findByRole('option', { name: 'Byte Busters' }),
    )

    expect(
      await within(drawer).findByText('An archived team cannot take people.'),
    ).toBeVisible()
  })

  it('is read-only without events.create', async () => {
    await renderPanel({
      permissions: ['events.review'],
      openPersonId: participantPersonDto.eventPersonId,
    })

    const drawer = await screen.findByRole('dialog', { name: 'Amina K.' })
    expect(within(drawer).getByText('Team Alpha')).toBeVisible()
    expect(
      within(drawer).queryByRole('button', { name: 'Edit details' }),
    ).not.toBeInTheDocument()
    expect(
      within(drawer).queryByRole('combobox', { name: 'Team' }),
    ).not.toBeInTheDocument()
  })

  it('is read-only on an archived event', async () => {
    await renderPanel({
      eventArchived: true,
      openPersonId: participantPersonDto.eventPersonId,
    })

    const drawer = await screen.findByRole('dialog', { name: 'Amina K.' })
    expect(
      within(drawer).queryByRole('button', { name: 'Edit details' }),
    ).not.toBeInTheDocument()
  })

  it('does not show a person of another event', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/person/get/:id`, () =>
        HttpResponse.json(
          { data: { ...participantPersonDto, eventId: 'another-event' } },
          { headers: corsHeaders },
        ),
      ),
    )
    await renderPanel({ openPersonId: participantPersonDto.eventPersonId })

    const drawer = await screen.findByRole('dialog', {
      name: 'Person not found',
    })
    expect(
      within(drawer).getByText('This person is not in this event'),
    ).toBeVisible()
    expect(
      within(drawer).queryByText('amina@example.com'),
    ).not.toBeInTheDocument()
  })

  it('asks the route to close the drawer', async () => {
    const { onClosePerson } = await renderPanel({
      openPersonId: participantPersonDto.eventPersonId,
    })

    const drawer = await screen.findByRole('dialog', { name: 'Amina K.' })
    await userEvent.click(within(drawer).getByRole('button', { name: 'Close' }))
    expect(onClosePerson).toHaveBeenCalled()
  })
})

// The route's part, for behaviour that needs the URL state to change: filters and the open person.
function StatefulPanel({
  initialPerson,
  teamsFailed = false,
}: {
  initialPerson?: string
  teamsFailed?: boolean
}) {
  const [filters, setFilters] = useState<PeopleFilters>({
    page: 1,
    pageSize: 20,
  })
  const [openPersonId, setOpenPersonId] = useState(initialPerson)
  return (
    <PeoplePanel
      eventId={eventDto.id}
      eventArchived={false}
      filters={filters}
      onFiltersChange={setFilters}
      openPersonId={openPersonId}
      onClosePerson={() => setOpenPersonId(undefined)}
      mismatchPage={1}
      onMismatchPageChange={() => undefined}
      teams={teamsFailed ? undefined : teams}
      teamsFailed={teamsFailed}
      personTypes={personTypes}
      personTypesFailed={false}
    />
  )
}

describe('PeoplePanel keyboard and links', () => {
  it("links each name to the person's drawer in the URL", async () => {
    await renderPanel()

    const link = await screen.findByRole('link', { name: 'Amina K.' })
    expect(link.getAttribute('href')).toContain(
      `person=${participantPersonDto.eventPersonId}`,
    )
  })

  it('opens the drawer from the list row at once, before the person is read again', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/person/get/:id`, async () => {
        await delay('infinite')
        return HttpResponse.json({}, { headers: corsHeaders })
      }),
    )
    // Reading the person never answers: the drawer can only show what the list already holds.
    await renderWithRouter(
      <StatefulPanel initialPerson={participantPersonDto.eventPersonId} />,
      { permissions: ['events.create'] },
    )

    expect(
      await screen.findByRole('dialog', { name: 'Amina K.' }),
    ).toBeVisible()
  })

  it("gives focus back to the person's link when the drawer closes", async () => {
    await renderWithRouter(
      <StatefulPanel initialPerson={participantPersonDto.eventPersonId} />,
      { permissions: ['events.create'] },
    )
    const drawer = await screen.findByRole('dialog', { name: 'Amina K.' })
    await userEvent.click(within(drawer).getByRole('button', { name: 'Close' }))

    await waitFor(() =>
      expect(screen.getByRole('link', { name: 'Amina K.' })).toHaveFocus(),
    )
  })

  it('gives focus to the People heading when the row is not on screen', async () => {
    answerPeople([staffPersonDto])
    await renderWithRouter(
      <StatefulPanel initialPerson={participantPersonDto.eventPersonId} />,
      { permissions: ['events.create'] },
    )
    const drawer = await screen.findByRole('dialog', { name: 'Amina K.' })
    await userEvent.click(within(drawer).getByRole('button', { name: 'Close' }))

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'People' })).toHaveFocus(),
    )
  })

  it('keeps focus in the search field after a search and after clearing it', async () => {
    await renderWithRouter(<StatefulPanel />, {
      permissions: ['events.create'],
    })
    const search = await screen.findByRole('searchbox', { name: 'Search' })

    await userEvent.type(search, 'amina{Enter}')
    expect(search).toHaveFocus()
    expect(search).toHaveValue('amina')

    await userEvent.click(
      screen.getByRole('button', { name: 'Clear the search' }),
    )
    expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveFocus()
    expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveValue('')
  })

  it('does not search for blanks', async () => {
    const { onFiltersChange } = await renderPanel()

    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Search' }),
      '   {Enter}',
    )
    expect(onFiltersChange).toHaveBeenLastCalledWith({ page: 1, pageSize: 20 })
  })

  it('says why the team filter is off when the teams failed to load', async () => {
    await renderWithRouter(<StatefulPanel teamsFailed />, {
      permissions: ['events.create'],
    })

    expect(
      await screen.findByText('The teams could not be loaded.'),
    ).toBeVisible()
    expect(
      screen.getByRole('combobox', { name: 'Team' }),
    ).toHaveAccessibleDescription('The teams could not be loaded.')
  })
})

describe('PeoplePanel identity mismatches', () => {
  // The participant is flagged and one mismatch is open until a resolve or dismiss call is made.
  function answerOpenMismatch() {
    let open = true
    const calls: string[] = []
    server.use(
      http.get(`${apiUrl}/v1/staff/person/list`, () => {
        const people = [
          { ...participantPersonDto, hasUnresolvedMismatch: open },
          staffPersonDto,
        ]
        return HttpResponse.json(
          { data: people, total: 2, page: 1, pageSize: 20 },
          { headers: corsHeaders },
        )
      }),
      http.get(`${apiUrl}/v1/staff/person/mismatch/list`, () =>
        HttpResponse.json(
          {
            data: open ? [mismatchDto] : [],
            total: open ? 1 : 0,
            page: 1,
            pageSize: 10,
          },
          { headers: corsHeaders },
        ),
      ),
      http.put(
        `${apiUrl}/v1/staff/person/mismatch/:action/:id`,
        ({ params }) => {
          calls.push(`${String(params.action)} ${String(params.id)}`)
          open = false
          return HttpResponse.json(
            {
              data: {
                id: mismatchDto.id,
                keptPersonId: mismatchDto.keptPerson.personId,
                otherPersonId: mismatchDto.otherPerson.personId,
                eventId: eventDto.id,
                resolvedAt: '2026-11-07T10:00:00.000Z',
                resolvedBy: '123456789012345678',
                dismissed: params.action === 'dismiss',
              },
            },
            { headers: corsHeaders },
          )
        },
      ),
    )
    return calls
  }

  it('shows the count, flags the person and puts both sides side by side', async () => {
    answerOpenMismatch()
    await renderPanel()

    const section = await screen.findByRole('region', {
      name: '1 identity mismatch to check',
    })
    const amina = screen.getByRole('row', { name: /Amina K\./ })
    expect(within(amina).getByText('Identity mismatch')).toBeVisible()
    const yanis = screen.getByRole('row', { name: /Yanis R\./ })
    expect(within(yanis).queryByText('Identity mismatch')).toBeNull()

    // The side in the event opens in the drawer; the other is read-only here.
    expect(
      within(section).getByRole('link', { name: 'Amina K.' }),
    ).toBeVisible()
    expect(within(section).getByText('Amina Kaci')).toBeVisible()
    expect(
      within(section).queryByRole('link', { name: 'Amina Kaci' }),
    ).toBeNull()
    expect(
      within(section).getByText(
        'Not in this event, so they cannot be changed here.',
      ),
    ).toBeVisible()
    expect(within(section).getByText('amina.kaci@example.com')).toBeVisible()
  })

  it('marks a mismatch resolved and drops the flag', async () => {
    const user = userEvent.setup()
    const calls = answerOpenMismatch()
    await renderPanel()

    await user.click(
      await screen.findByRole('button', { name: 'Mark resolved' }),
    )

    expect(await screen.findByText('The mismatch is resolved.')).toBeVisible()
    expect(calls).toEqual([`resolve ${mismatchDto.id}`])
    await waitFor(() =>
      expect(
        screen.queryByRole('region', { name: /identity mismatch/ }),
      ).toBeNull(),
    )
    await waitFor(() =>
      expect(screen.queryByText('Identity mismatch')).toBeNull(),
    )
  })

  it('dismisses a mismatch only once HR confirms they are different people', async () => {
    const user = userEvent.setup()
    const calls = answerOpenMismatch()
    await renderPanel()

    await user.click(
      await screen.findByRole('button', { name: 'Different people' }),
    )
    const confirm = await screen.findByRole('alertdialog', {
      name: 'Keep them as different people?',
    })
    expect(calls).toEqual([])
    await user.click(
      within(confirm).getByRole('button', { name: 'Different people' }),
    )

    await waitFor(() => expect(calls).toEqual([`dismiss ${mismatchDto.id}`]))
    await waitFor(() =>
      expect(
        screen.queryByRole('region', { name: /identity mismatch/ }),
      ).toBeNull(),
    )
  })

  it('shows a refusal next to the mismatch', async () => {
    const user = userEvent.setup()
    answerOpenMismatch()
    server.use(
      http.put(`${apiUrl}/v1/staff/person/mismatch/:action/:id`, () =>
        HttpResponse.json(
          { statusCode: 51213, message: 'Already resolved' },
          { status: 409, headers: corsHeaders },
        ),
      ),
    )
    await renderPanel()

    await user.click(
      await screen.findByRole('button', { name: 'Mark resolved' }),
    )

    expect(
      await screen.findByText('This mismatch was already resolved.'),
    ).toBeVisible()
  })

  it('is read-only without events.create', async () => {
    answerOpenMismatch()
    await renderPanel({ permissions: ['events.review'] })

    const section = await screen.findByRole('region', {
      name: '1 identity mismatch to check',
    })
    expect(within(section).queryByRole('button')).toBeNull()
    expect(
      within(section).getByRole('link', { name: 'Amina K.' }),
    ).toBeVisible()
  })

  it('flags the open person in the drawer', async () => {
    answerOpenMismatch()
    server.use(
      http.get(`${apiUrl}/v1/staff/person/get/:id`, () =>
        HttpResponse.json(
          { data: { ...participantPersonDto, hasUnresolvedMismatch: true } },
          { headers: corsHeaders },
        ),
      ),
    )
    await renderPanel({ openPersonId: participantPersonDto.eventPersonId })

    const drawer = await screen.findByRole('dialog')
    expect(await within(drawer).findByText('Identity mismatch')).toBeVisible()
  })

  it('shows nothing when there is no mismatch', async () => {
    await renderPanel()

    await screen.findByRole('row', { name: /Amina K\./ })
    expect(
      screen.queryByRole('region', { name: /identity mismatch/ }),
    ).toBeNull()
  })
})
