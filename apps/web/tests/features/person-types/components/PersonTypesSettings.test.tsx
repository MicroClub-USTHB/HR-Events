import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import type { EventPermission, PersonTypeDto } from '@hr-event/contracts'
import { describe, expect, it } from 'vitest'
import { PersonTypesSettings } from '@/features/person-types'
import {
  apiUrl,
  corsHeaders,
  juryTypeDto,
  participantTypeDto,
  personTypeDtos,
  staffTypeDto,
} from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

// The list answers with `types` as it is at each request, so a test changes it the way the API would
// after a create, rename or archive (the screen re-reads the list after each change).
function answerTypes(types: PersonTypeDto[] = [...personTypeDtos]) {
  server.use(
    http.get(`${apiUrl}/v1/staff/person-type/list`, () =>
      HttpResponse.json(
        { data: types, total: types.length, page: 1, pageSize: 100 },
        { headers: corsHeaders },
      ),
    ),
  )
  return types
}

/** Puts `next` where the type with the same id was, as the API would after a rename or archive. */
function replaceType(types: PersonTypeDto[], next: PersonTypeDto) {
  types.splice(
    types.findIndex((type) => type.id === next.id),
    1,
    next,
  )
}

/** Renders the section and, unless `open` is false, opens it (it starts closed). */
async function renderSettings(
  permissions: EventPermission[] = ['events.create'],
  { open = true }: { open?: boolean } = {},
) {
  await renderWithRouter(<PersonTypesSettings />, { permissions })
  if (open) {
    await userEvent.click(
      await screen.findByRole('button', { name: /^Person types/ }),
    )
  }
}

describe('PersonTypesSettings', () => {
  it('announces the list loading once and hides its row skeletons', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/person-type/list`, async () => {
        await delay('infinite')
        return HttpResponse.json({ data: [] }, { headers: corsHeaders })
      }),
    )
    await renderSettings()

    const announcements = screen.getAllByRole('status')
    expect(announcements).toHaveLength(1)
    expect(announcements[0]).toHaveTextContent('Loading the person types')
    const skeletons = document.querySelectorAll('[data-slot="skeleton"]')
    expect(skeletons).toHaveLength(4)
    expect(
      document.querySelectorAll('[data-slot="skeleton"][aria-hidden="true"]'),
    ).toHaveLength(skeletons.length)
  })

  it('starts closed, with the number of active types', async () => {
    await renderSettings(['events.create'], { open: false })

    const toggle = await screen.findByRole('button', { name: 'Person types 3' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText('jury')).not.toBeInTheDocument()
    // The count is in the button, not in the section's name.
    expect(
      screen.getByRole('region', { name: 'Person types' }),
    ).toBeInTheDocument()
    await userEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(await screen.findByText('jury')).toBeVisible()
  })

  it('lists the active types and locks the built-in ones', async () => {
    await renderSettings()

    expect(await screen.findByText('jury')).toBeVisible()
    for (const name of ['staff', 'participant']) {
      const row = screen.getByText(name).closest('li')
      expect(row).not.toBeNull()
      expect(within(row as HTMLElement).getByText('Built in')).toBeVisible()
      expect(
        within(row as HTMLElement).queryByRole('button'),
      ).not.toBeInTheDocument()
    }
    expect(screen.getByRole('button', { name: 'Rename jury' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Archive jury' })).toBeVisible()
  })

  it('keeps archived types in a closed section', async () => {
    await renderSettings()

    const toggle = await screen.findByRole('button', { name: 'Archived (1)' })
    expect(screen.queryByText('Volunteer')).not.toBeInTheDocument()
    await userEvent.click(toggle)
    expect(await screen.findByText('Volunteer')).toBeVisible()
    expect(
      screen.queryByRole('button', { name: 'Rename Volunteer' }),
    ).not.toBeInTheDocument()
  })

  it('shows no archived section when nothing is archived', async () => {
    answerTypes([staffTypeDto, participantTypeDto, juryTypeDto])
    await renderSettings()

    await screen.findByText('jury')
    expect(
      screen.queryByRole('button', { name: /^Archived/ }),
    ).not.toBeInTheDocument()
  })

  it('shows the list read-only without events.create', async () => {
    await renderSettings(['events.review'])

    await screen.findByText('jury')
    expect(
      screen.queryByRole('button', { name: 'Add type' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Rename jury' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Archive jury' }),
    ).not.toBeInTheDocument()
  })

  it('shows an error with a retry', async () => {
    server.use(
      http.get(
        `${apiUrl}/v1/staff/person-type/list`,
        () => new HttpResponse(null, { status: 500, headers: corsHeaders }),
        { once: true },
      ),
    )
    await renderSettings()

    expect(
      await screen.findByText('The person types could not be loaded'),
    ).toBeVisible()
    // Opened, the section does not claim the list is empty.
    expect(screen.queryByText('No person types yet')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('jury')).toBeVisible()
  })

  it('adds a type', async () => {
    const types = answerTypes()
    let body: unknown
    server.use(
      http.post(
        `${apiUrl}/v1/staff/person-type/create`,
        async ({ request }) => {
          body = await request.json()
          const created = { ...juryTypeDto, id: 'new', name: 'Speaker' }
          types.push(created)
          return HttpResponse.json(
            { data: created },
            { status: 201, headers: corsHeaders },
          )
        },
      ),
    )
    await renderSettings()

    await userEvent.click(
      await screen.findByRole('button', { name: 'Add type' }),
    )
    const dialog = await screen.findByRole('dialog', {
      name: 'New person type',
    })
    await userEvent.type(within(dialog).getByLabelText(/Name/), ' Speaker ')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Add type' }),
    )

    expect(await screen.findByText('“Speaker” is added.')).toBeVisible()
    // Trimmed before it is sent, like the API does.
    expect(body).toEqual({ name: 'Speaker' })
    expect(await screen.findByText('Speaker')).toBeVisible()
  })

  it('asks for a name before sending anything', async () => {
    await renderSettings()

    await userEvent.click(
      await screen.findByRole('button', { name: 'Add type' }),
    )
    const dialog = await screen.findByRole('dialog', {
      name: 'New person type',
    })
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Add type' }),
    )

    expect(await within(dialog).findByText('Enter a name.')).toBeVisible()
  })

  it('puts a taken name under the name field', async () => {
    server.use(
      http.post(`${apiUrl}/v1/staff/person-type/create`, () =>
        HttpResponse.json(
          { statusCode: 51201 },
          { status: 409, headers: corsHeaders },
        ),
      ),
    )
    await renderSettings()

    await userEvent.click(
      await screen.findByRole('button', { name: 'Add type' }),
    )
    const dialog = await screen.findByRole('dialog', {
      name: 'New person type',
    })
    await userEvent.type(within(dialog).getByLabelText(/Name/), 'jury')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Add type' }),
    )

    // Said once, under the field (no alert repeating it), and focus is back in the field.
    expect(
      await within(dialog).findByText(
        'A person type with this name already exists.',
      ),
    ).toBeVisible()
    expect(
      within(dialog).queryByText('The person type was not added'),
    ).not.toBeInTheDocument()
    await waitFor(() =>
      expect(within(dialog).getByLabelText(/Name/)).toHaveFocus(),
    )
  })

  it('shows other refusals in an alert inside the dialog', async () => {
    server.use(
      http.post(
        `${apiUrl}/v1/staff/person-type/create`,
        () => new HttpResponse(null, { status: 500, headers: corsHeaders }),
      ),
    )
    await renderSettings()

    await userEvent.click(
      await screen.findByRole('button', { name: 'Add type' }),
    )
    const dialog = await screen.findByRole('dialog', {
      name: 'New person type',
    })
    await userEvent.type(within(dialog).getByLabelText(/Name/), 'Speaker')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Add type' }),
    )

    expect(
      await within(dialog).findByText('The person type was not added'),
    ).toBeVisible()
    expect(
      within(dialog).getByText('Something went wrong. Try again.'),
    ).toBeVisible()
  })

  it('shows a refused rename under the field and keeps focus there', async () => {
    server.use(
      http.put(`${apiUrl}/v1/staff/person-type/update/:id`, () =>
        HttpResponse.json(
          { statusCode: 51201 },
          { status: 409, headers: corsHeaders },
        ),
      ),
    )
    await renderSettings()

    await userEvent.click(
      await screen.findByRole('button', { name: 'Rename jury' }),
    )
    const field = screen.getByRole('textbox', { name: 'New name for jury' })
    await userEvent.clear(field)
    await userEvent.type(field, 'mentor')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(
      await screen.findByText('A person type with this name already exists.'),
    ).toBeVisible()
    await waitFor(() => expect(field).toHaveFocus())
  })

  it('renames a type in its row', async () => {
    const types = answerTypes()
    let body: unknown
    server.use(
      http.put(
        `${apiUrl}/v1/staff/person-type/update/:id`,
        async ({ request }) => {
          body = await request.json()
          const renamed = { ...juryTypeDto, name: 'Judge' }
          replaceType(types, renamed)
          return HttpResponse.json({ data: renamed }, { headers: corsHeaders })
        },
      ),
    )
    await renderSettings()

    await userEvent.click(
      await screen.findByRole('button', { name: 'Rename jury' }),
    )
    const field = screen.getByRole('textbox', { name: 'New name for jury' })
    expect(field).toHaveFocus()
    await userEvent.clear(field)
    await userEvent.type(field, 'Judge')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Renamed to “Judge”.')).toBeVisible()
    expect(body).toEqual({ name: 'Judge' })
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Rename Judge' }),
      ).toHaveFocus(),
    )
  })

  it('closes the rename with Escape and sends nothing', async () => {
    let called = false
    server.use(
      http.put(`${apiUrl}/v1/staff/person-type/update/:id`, () => {
        called = true
        return HttpResponse.json(
          { data: juryTypeDto },
          { headers: corsHeaders },
        )
      }),
    )
    await renderSettings()

    await userEvent.click(
      await screen.findByRole('button', { name: 'Rename jury' }),
    )
    await userEvent.keyboard('{Escape}')

    expect(
      screen.queryByRole('textbox', { name: 'New name for jury' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Rename jury' })).toHaveFocus()
    expect(called).toBe(false)
  })

  it('archives a type after a confirmation', async () => {
    const types = answerTypes()
    let archivedId: string | undefined
    server.use(
      http.post<{ id: string }>(
        `${apiUrl}/v1/staff/person-type/archive/:id`,
        ({ params }) => {
          archivedId = params.id
          const archived = {
            ...juryTypeDto,
            archivedAt: '2026-11-05T12:00:00.000Z',
          }
          replaceType(types, archived)
          return HttpResponse.json({ data: archived }, { headers: corsHeaders })
        },
      ),
    )
    await renderSettings()

    await userEvent.click(
      await screen.findByRole('button', { name: 'Archive jury' }),
    )
    const dialog = await screen.findByRole('alertdialog', {
      name: 'Archive “jury”?',
    })
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Archive' }),
    )

    expect(await screen.findByText('“jury” is archived.')).toBeVisible()
    expect(archivedId).toBe(juryTypeDto.id)
    // It moves to the archived section, and focus goes to the section's toggle.
    expect(screen.getByRole('button', { name: 'Archived (2)' })).toBeVisible()
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: /^Person types/ }),
      ).toHaveFocus(),
    )
  })
})
