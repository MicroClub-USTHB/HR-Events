import { http, HttpResponse } from 'msw'
import type { EventDto, IAuthMeResponse } from '@hr-event/contracts'

export const apiUrl = 'http://localhost:4000'

// The API allows the web origin with credentials; jsdom enforces CORS, so mocked responses must carry the same headers.
export const corsHeaders = {
  'Access-Control-Allow-Origin': 'http://localhost:3000',
  'Access-Control-Allow-Credentials': 'true',
}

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

export const meDto: IAuthMeResponse = {
  discordId: '123456789012345678',
  displayName: 'Sara B.',
  permissions: ['events.create', 'events.responses.read', 'events.email.send'],
}

export const handlers = [
  http.get(`${apiUrl}/v1/staff/event/list`, () =>
    HttpResponse.json(
      { data: [eventDto], total: 1, page: 1, pageSize: 20 },
      { headers: corsHeaders },
    ),
  ),
  http.get(`${apiUrl}/v1/staff/auth/me`, () =>
    HttpResponse.json({ data: meDto }, { headers: corsHeaders }),
  ),
  http.post(
    `${apiUrl}/v1/staff/auth/logout`,
    () => new HttpResponse(null, { status: 204, headers: corsHeaders }),
  ),
]
