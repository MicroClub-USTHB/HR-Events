import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { EnumDiscordStatusCodeError } from '@hr-event/contracts'
import type {
  CreateDiscordLayoutDto,
  DiscordLayoutDto,
  EventPermission,
} from '@hr-event/contracts'
import { describe, expect, it } from 'vitest'
import { DiscordLayoutsSettings } from '@/features/discord'
import { apiUrl, corsHeaders, discordLayoutDto } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

// The templates the API answers; the write handlers change them, as the real API would.
function answerLayouts(layouts: DiscordLayoutDto[]) {
  const state = { current: layouts }
  server.use(
    http.get(`${apiUrl}/v1/staff/discord-layout/list`, () =>
      HttpResponse.json(
        {
          data: state.current,
          total: state.current.length,
          page: 1,
          pageSize: 100,
        },
        { headers: corsHeaders },
      ),
    ),
  )
  return state
}

// Accepts a new template and keeps what was sent, for the test to check.
function answerCreate(layouts: { current: DiscordLayoutDto[] }) {
  const created: { sent?: CreateDiscordLayoutDto } = {}
  server.use(
    http.post(
      `${apiUrl}/v1/staff/discord-layout/create`,
      async ({ request }) => {
        // The test's own handler: the client sends the contract's shape.
        const body = (await request.json()) as CreateDiscordLayoutDto
        created.sent = body
        const dto: DiscordLayoutDto = { ...discordLayoutDto, ...body }
        layouts.current = [dto]
        return HttpResponse.json(
          { data: dto },
          { status: 201, headers: corsHeaders },
        )
      },
    ),
  )
  return created
}

async function renderSettings(
  permissions: EventPermission[] = ['events.create'],
) {
  await renderWithRouter(<DiscordLayoutsSettings />, { permissions })
}

// Pasted, not typed key by key: the editor has many fields and typing them all is slow.
async function fill(field: HTMLElement, text: string) {
  await userEvent.clear(field)
  await userEvent.paste(text)
}

// The section is always open (Settings shows one section at a time): waiting for its heading is enough.
async function openSection() {
  await screen.findByRole('heading', { name: /Discord layout templates/ })
}

describe('DiscordLayoutsSettings', () => {
  it('lists the templates with what each creates', async () => {
    answerLayouts([discordLayoutDto])
    await renderSettings()
    await openSection()

    const row = (await screen.findByText('Hackathon')).closest('li')
    expect(row).toHaveTextContent('1 category · 2 channels · 2 roles')
    expect(screen.getByRole('button', { name: 'Edit Hackathon' })).toBeVisible()
  })

  it('shows no write controls without events.create', async () => {
    answerLayouts([discordLayoutDto])
    await renderSettings(['events.review'])
    await openSection()

    expect(await screen.findByText('Hackathon')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Add template' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Edit Hackathon' })).toBeNull()
    expect(
      screen.queryByRole('button', { name: 'Delete Hackathon' }),
    ).toBeNull()
  })

  it('says when there is no template yet', async () => {
    answerLayouts([])
    await renderSettings()
    await openSection()

    expect(await screen.findByText('No layout template yet')).toBeVisible()
  })

  it('shows an error with a retry when the list cannot be read', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/discord-layout/list`, () =>
        HttpResponse.json(
          { statusCode: 50000 },
          { status: 500, headers: corsHeaders },
        ),
      ),
    )
    await renderSettings()

    expect(
      await screen.findByText('The layout templates could not be loaded'),
    ).toBeVisible()

    answerLayouts([discordLayoutDto])
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    await openSection()
    expect(await screen.findByText('Hackathon')).toBeVisible()
  })

  it('points at the fields to fix before sending anything', async () => {
    answerLayouts([])
    await renderSettings()
    await userEvent.click(
      await screen.findByRole('button', { name: 'Add template' }),
    )
    const dialog = await screen.findByRole('dialog')

    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Save template' }),
    )

    expect(within(dialog).getByText('Enter the template name.')).toBeVisible()
    expect(within(dialog).getByText('Enter the category name.')).toBeVisible()
    expect(within(dialog).getByText('Enter the channel name.')).toBeVisible()
  })

  it('adds a template with its categories and channels', async () => {
    const layouts = answerLayouts([])
    const created = answerCreate(layouts)
    await renderSettings()
    await userEvent.click(
      await screen.findByRole('button', { name: 'Add template' }),
    )
    const dialog = await screen.findByRole('dialog')
    const field = (name: string) =>
      within(dialog).getByRole('textbox', { name })

    await fill(field('Template name'), 'Workshop')
    await fill(field('Name of category 1'), '{event}')
    await fill(field('Name of channel 1 in category 1'), 'general')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Add channel' }),
    )
    // The new row takes focus.
    expect(field('Name of channel 2 in category 1')).toHaveFocus()
    await userEvent.paste('stage')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Save template' }),
    )

    expect(await screen.findByText('“Workshop” is added.')).toBeVisible()
    expect(created.sent).toEqual({
      name: 'Workshop',
      definition: {
        categories: [
          {
            name: '{event}',
            channels: [
              { name: 'general', type: 'text' },
              { name: 'stage', type: 'text' },
            ],
          },
        ],
        roles: [],
      },
    })
    // The section opens on the new template.
    const row = (await screen.findByText('Workshop')).closest('li')
    expect(row).toHaveTextContent('1 category · 2 channels · 0 roles')
  })

  it('makes a channel a voice channel', async () => {
    const created = answerCreate(answerLayouts([]))
    await renderSettings()
    await userEvent.click(
      await screen.findByRole('button', { name: 'Add template' }),
    )
    const dialog = await screen.findByRole('dialog')
    const field = (name: string) =>
      within(dialog).getByRole('textbox', { name })

    await fill(field('Template name'), 'Workshop')
    await fill(field('Name of category 1'), 'Rooms')
    await fill(field('Name of channel 1 in category 1'), 'stage')
    await userEvent.click(
      within(dialog).getByRole('combobox', {
        name: 'Type of channel 1 in category 1',
      }),
    )
    await userEvent.click(await screen.findByRole('option', { name: 'Voice' }))
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Save template' }),
    )

    expect(await screen.findByText('“Workshop” is added.')).toBeVisible()
    expect(created.sent?.definition.categories).toEqual([
      { name: 'Rooms', channels: [{ name: 'stage', type: 'voice' }] },
    ])
  })

  it('adds roles, with a colour or without', async () => {
    const created = answerCreate(answerLayouts([]))
    await renderSettings()
    await userEvent.click(
      await screen.findByRole('button', { name: 'Add template' }),
    )
    const dialog = await screen.findByRole('dialog')
    const field = (name: string) =>
      within(dialog).getByRole('textbox', { name })
    const addRole = within(dialog).getByRole('button', { name: 'Add role' })

    await fill(field('Template name'), 'Workshop')
    await fill(field('Name of category 1'), 'Rooms')
    await fill(field('Name of channel 1 in category 1'), 'general')
    await userEvent.click(addRole)
    await userEvent.paste('Speaker')
    await fill(field('Colour of role 1'), '5865f2')
    await userEvent.click(addRole)
    await userEvent.paste('Guest')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Save template' }),
    )

    expect(await screen.findByText('“Workshop” is added.')).toBeVisible()
    expect(created.sent?.definition.roles).toEqual([
      { name: 'Speaker', color: 0x5865f2 },
      { name: 'Guest' },
    ])
  })

  it('edits a template and says when its new name is taken', async () => {
    const layouts = answerLayouts([discordLayoutDto])
    let taken = true
    server.use(
      http.put(
        `${apiUrl}/v1/staff/discord-layout/update/${discordLayoutDto.id}`,
        async ({ request }) => {
          if (taken) {
            return HttpResponse.json(
              { statusCode: EnumDiscordStatusCodeError.layoutNameTaken },
              { status: 409, headers: corsHeaders },
            )
          }
          const body = (await request.json()) as CreateDiscordLayoutDto
          const updated: DiscordLayoutDto = { ...discordLayoutDto, ...body }
          layouts.current = [updated]
          return HttpResponse.json({ data: updated }, { headers: corsHeaders })
        },
      ),
    )
    await renderSettings()
    await openSection()
    await userEvent.click(
      await screen.findByRole('button', { name: 'Edit Hackathon' }),
    )
    const dialog = await screen.findByRole('dialog')

    // The editor starts from the saved template.
    expect(
      within(dialog).getByRole('textbox', { name: 'Name of role 1' }),
    ).toHaveValue('Participant')
    expect(
      within(dialog).getByRole('textbox', { name: 'Colour of role 1' }),
    ).toHaveValue('5865F2')

    await fill(
      within(dialog).getByRole('textbox', { name: 'Template name' }),
      'Datathon',
    )
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Remove role 2' }),
    )
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Save template' }),
    )
    expect(
      await within(dialog).findAllByText(
        'A layout template with this name already exists.',
      ),
    ).not.toHaveLength(0)

    taken = false
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Save template' }),
    )

    expect(await screen.findByText('“Datathon” is saved.')).toBeVisible()
    const row = (await screen.findByText('Datathon')).closest('li')
    expect(row).toHaveTextContent('1 category · 2 channels · 1 role')
  })

  it('deletes a template after a confirmation', async () => {
    const layouts = answerLayouts([discordLayoutDto])
    server.use(
      http.delete(
        `${apiUrl}/v1/staff/discord-layout/delete/${discordLayoutDto.id}`,
        () => {
          layouts.current = []
          return HttpResponse.json(
            { data: discordLayoutDto },
            { headers: corsHeaders },
          )
        },
      ),
    )
    await renderSettings()
    await openSection()
    await userEvent.click(
      await screen.findByRole('button', { name: 'Delete Hackathon' }),
    )

    const confirm = await screen.findByRole('alertdialog')
    expect(within(confirm).getByText('Delete “Hackathon”?')).toBeVisible()
    await userEvent.click(
      within(confirm).getByRole('button', { name: 'Delete' }),
    )

    expect(await screen.findByText('“Hackathon” is deleted.')).toBeVisible()
    expect(await screen.findByText('No layout template yet')).toBeVisible()
  })
})
