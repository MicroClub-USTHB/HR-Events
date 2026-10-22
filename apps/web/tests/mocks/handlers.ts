import { http, HttpResponse } from 'msw'
import type { EventDto } from '@hr-event/contracts'

export const apiUrl = 'http://localhost:4000'

export const eventDto: EventDto = {
  id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
  name: 'Hackathon',
  startsAt: '2026-11-01T09:00:00.000Z',
  endsAt: '2026-11-01T18:00:00.000Z',
  location: 'USTHB',
  description: '',
  isTeamBased: true,
  discordInviteUrl: null,
  registrationStatus: 'open',
  archivedAt: null,
}

export const handlers = [
  http.get(`${apiUrl}/v1/staff/event/list`, () =>
    HttpResponse.json({ data: [eventDto], total: 1, page: 1, pageSize: 20 }),
  ),
]
