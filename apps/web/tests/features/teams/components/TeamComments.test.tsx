import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import type { EventPermission, TeamCommentDto } from '@hr-event/contracts'
import { describe, expect, it } from 'vitest'
import { TeamComments } from '@/features/teams'
import { apiUrl, corsHeaders, teamDto } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const listPath = `${apiUrl}/v1/staff/team/comment/list/${teamDto.id}`
const createPath = `${apiUrl}/v1/staff/team/comment/create/${teamDto.id}`

const comment = (overrides: Partial<TeamCommentDto> = {}): TeamCommentDto => ({
  id: 'c1',
  teamId: teamDto.id,
  authorDiscordId: '123456789012345678',
  authorName: 'Sara B.',
  body: 'Two of them are first-years.',
  createdAt: '2026-11-27T10:00:00.000Z',
  ...overrides,
})

function answerComments(comments: TeamCommentDto[]) {
  server.use(
    http.get(listPath, () =>
      HttpResponse.json({ data: comments }, { headers: corsHeaders }),
    ),
  )
}

// A server that remembers: a note added or deleted is there, or gone, when the list is read again.
function serveComments(initial: TeamCommentDto[]) {
  const store = [...initial]
  const received: { created?: unknown; deleted?: string } = {}
  server.use(
    http.get(listPath, () =>
      HttpResponse.json({ data: store }, { headers: corsHeaders }),
    ),
    http.post(createPath, async ({ request }) => {
      const payload = (await request.json()) as { body: string }
      received.created = payload
      const created = comment({ id: 'c9', body: payload.body })
      store.push(created)
      return HttpResponse.json(
        { data: created },
        { status: 201, headers: corsHeaders },
      )
    }),
    http.delete<{ id: string }>(
      `${apiUrl}/v1/staff/team/comment/delete/:id`,
      ({ params }) => {
        received.deleted = params.id
        const at = store.findIndex((item) => item.id === params.id)
        const [removed] = store.splice(at, 1)
        return HttpResponse.json({ data: removed }, { headers: corsHeaders })
      },
    ),
  )
  return received
}

async function renderComments(
  permissions: EventPermission[] = ['events.create'],
  readOnly = false,
) {
  await renderWithRouter(
    <TeamComments
      teamId={teamDto.id}
      teamName={teamDto.name}
      readOnly={readOnly}
    />,
    { permissions },
  )
}

describe('TeamComments', () => {
  it('shows each note with who wrote it, oldest first', async () => {
    answerComments([
      comment(),
      comment({ id: 'c2', authorName: 'Omar L.', body: 'Needs a mentor.' }),
    ])
    await renderComments()

    const notes = await screen.findByRole('list', { name: 'Notes' })
    const rows = within(notes).getAllByRole('listitem')
    expect(rows).toHaveLength(2)
    expect(rows[0]).toHaveTextContent('Sara B.')
    expect(rows[0]).toHaveTextContent('Two of them are first-years.')
    expect(rows[1]).toHaveTextContent('Omar L.')
  })

  it('says so when there is no note yet', async () => {
    answerComments([])
    await renderComments()

    expect(await screen.findByText('No notes yet.')).toBeVisible()
  })

  it('announces loading with a labelled placeholder', async () => {
    server.use(
      http.get(listPath, async () => {
        await delay('infinite')
        return HttpResponse.json({ data: [] }, { headers: corsHeaders })
      }),
    )
    await renderComments()

    expect(await screen.findByLabelText('Loading the notes')).toBeVisible()
  })

  it('adds a note and shows it at once', async () => {
    const received = serveComments([])
    const user = userEvent.setup()
    await renderComments()

    await user.type(
      await screen.findByLabelText('Add a note'),
      '  Great team.  ',
    )
    await user.click(screen.getByRole('button', { name: 'Add note' }))

    expect(await screen.findByText('Great team.')).toBeVisible()
    expect(received.created).toEqual({ body: 'Great team.' })
    expect(screen.getByLabelText('Add a note')).toHaveValue('')
  })

  it('asks for something to write before calling the API', async () => {
    answerComments([])
    let called = false
    server.use(
      http.post(createPath, () => {
        called = true
        return HttpResponse.json({}, { status: 500, headers: corsHeaders })
      }),
    )
    const user = userEvent.setup()
    await renderComments()

    await user.type(await screen.findByLabelText('Add a note'), '   ')
    await user.click(screen.getByRole('button', { name: 'Add note' }))

    expect(await screen.findByText('Write a note first.')).toBeVisible()
    expect(called).toBe(false)
  })

  it('keeps the draft and says why when the note is refused', async () => {
    answerComments([])
    server.use(
      http.post(createPath, () =>
        HttpResponse.json(
          { statusCode: 500, message: 'Down' },
          { status: 500, headers: corsHeaders },
        ),
      ),
    )
    const user = userEvent.setup()
    await renderComments()

    await user.type(await screen.findByLabelText('Add a note'), 'Keep me')
    await user.click(screen.getByRole('button', { name: 'Add note' }))

    expect(
      await screen.findByText('Something went wrong. Try again.'),
    ).toBeVisible()
    expect(screen.getByLabelText('Add a note')).toHaveValue('Keep me')
  })

  it('lets HR delete a note', async () => {
    const received = serveComments([comment()])
    const user = userEvent.setup()
    await renderComments()

    await user.click(
      await screen.findByRole('button', { name: 'Delete the note by Sara B.' }),
    )

    await waitFor(() => expect(received.deleted).toBe('c1'))
    await waitFor(() =>
      expect(
        screen.queryByText('Two of them are first-years.'),
      ).not.toBeInTheDocument(),
    )
  })

  it('lets a reviewer read and write, but not delete', async () => {
    answerComments([comment()])
    await renderComments(['events.review'])

    expect(await screen.findByText('Sara B.')).toBeVisible()
    expect(screen.getByLabelText('Add a note')).toBeVisible()
    expect(
      screen.queryByRole('button', { name: /^Delete the note/ }),
    ).not.toBeInTheDocument()
  })

  it('shows nothing to a member who may neither review nor manage', async () => {
    answerComments([comment()])
    await renderComments(['events.checkin'])

    expect(screen.queryByText('Sara B.')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Add a note')).not.toBeInTheDocument()
  })

  it('is read-only when the event is archived', async () => {
    answerComments([comment()])
    await renderComments(['events.create'], true)

    expect(await screen.findByText('Sara B.')).toBeVisible()
    expect(screen.queryByLabelText('Add a note')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /^Delete the note/ }),
    ).not.toBeInTheDocument()
  })
})
