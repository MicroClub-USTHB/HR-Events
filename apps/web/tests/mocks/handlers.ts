import { http, HttpResponse } from 'msw'
import type {
  CreateEventDto,
  CreateEmailTemplateDto,
  CreateEventPhaseDto,
  EmailTemplateDto,
  EventDto,
  PreviewEmailTemplateDto,
  EventPhaseDto,
  IAuthMeResponse,
  CreateTeamDto,
  PersonTypeDto,
  ReorderEventPhasesDto,
  TeamDto,
  UpdateEventDto,
  UpdateEmailTemplateDto,
  UpdateEventPhaseDto,
} from '@hr-event/contracts'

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
  phaseId: null,
  createdBy: null,
  archivedAt: null,
}

export const phaseDto: EventPhaseDto = {
  id: '6b1f0b0e-2a56-4a54-9b0f-0c1d9f3a7a10',
  name: 'Planning',
  position: 1,
}

export const secondPhaseDto: EventPhaseDto = {
  id: '9d2c4e1a-7b3f-4c8d-a1e5-3f6b8c0d2e47',
  name: 'Registration',
  position: 2,
}

export const teamDto: TeamDto = {
  id: '3f2a6c1e-5b7d-4e9f-8a0b-1c2d3e4f5a61',
  eventId: eventDto.id,
  name: 'Team Alpha',
  description: 'Hackathon, track A',
  archivedAt: null,
}

export const secondTeamDto: TeamDto = {
  id: '7c4e2a9b-1d3f-4b6a-9e8c-5f0a2b4d6c83',
  eventId: eventDto.id,
  name: 'Byte Busters',
  description: '',
  archivedAt: null,
}

// The seeded built-in types, one custom type and one archived type (the API lists archived ones too).
export const staffTypeDto: PersonTypeDto = {
  id: '1d9e4c2a-6b8f-4a3d-9c1e-2f4a6b8d0e11',
  name: 'staff',
  isBuiltin: true,
  archivedAt: null,
}

export const participantTypeDto: PersonTypeDto = {
  id: '2e8f5d3b-7c9a-4b4e-8d2f-3a5b7c9e1f22',
  name: 'participant',
  isBuiltin: true,
  archivedAt: null,
}

export const juryTypeDto: PersonTypeDto = {
  id: '3f7a6e4c-8d1b-4c5f-9e3a-4b6c8d1f2a33',
  name: 'jury',
  isBuiltin: false,
  archivedAt: null,
}

export const archivedTypeDto: PersonTypeDto = {
  id: '4a6b7f5d-9e2c-4d6a-8f4b-5c7d9e2a3b44',
  name: 'Volunteer',
  isBuiltin: false,
  archivedAt: '2026-11-05T10:00:00.000Z',
}

export const personTypeDtos = [
  staffTypeDto,
  participantTypeDto,
  juryTypeDto,
  archivedTypeDto,
]

export const acceptedDefaultDto: EmailTemplateDto = {
  id: '7a1e2c3d-4b5f-4a6e-8c7d-9e0f1a2b3c01',
  eventId: null,
  personTypeId: null,
  kind: 'accepted',
  subject: 'You are in: {{eventName}}',
  body: 'Hi {{name}},\n\nSee you at {{eventLocation}}.\n{{qrCode}}',
  updatedBy: '123456789012345678',
}

export const rejectedDefaultDto: EmailTemplateDto = {
  id: '7a1e2c3d-4b5f-4a6e-8c7d-9e0f1a2b3c02',
  eventId: null,
  personTypeId: null,
  kind: 'rejected',
  subject: 'About {{eventName}}',
  body: 'Hi {{name}},\n\nThank you for applying.',
  updatedBy: '123456789012345678',
}

// The hackathon's own acceptance email for jury members.
export const acceptedOverrideDto: EmailTemplateDto = {
  id: '7a1e2c3d-4b5f-4a6e-8c7d-9e0f1a2b3c03',
  eventId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
  personTypeId: '3f7a6e4c-8d1b-4c5f-9e3a-4b6c8d1f2a33',
  kind: 'accepted',
  subject: 'Judge {{eventName}}',
  body: 'Dear {{name}},\n\nThank you for judging.',
  updatedBy: '123456789012345678',
}

export const defaultTemplateDtos = [acceptedDefaultDto, rejectedDefaultDto]

export const meDto: IAuthMeResponse = {
  discordId: '123456789012345678',
  displayName: 'Sara B.',
  permissions: ['events.create', 'events.responses.read', 'events.email.send'],
}

export const handlers = [
  // jsdom sends a CORS preflight before a PUT or DELETE; answered like the API's enableCors defaults.
  http.options(
    `${apiUrl}/*`,
    ({ request }) =>
      new HttpResponse(null, {
        status: 204,
        headers: {
          ...corsHeaders,
          'Access-Control-Allow-Methods': 'GET,HEAD,PUT,PATCH,POST,DELETE',
          'Access-Control-Allow-Headers':
            request.headers.get('Access-Control-Request-Headers') ?? '',
        },
      }),
  ),
  http.get(`${apiUrl}/v1/staff/event/list`, () =>
    HttpResponse.json(
      { data: [eventDto], total: 1, page: 1, pageSize: 20 },
      { headers: corsHeaders },
    ),
  ),
  http.get(`${apiUrl}/v1/staff/event/get/:id`, () =>
    HttpResponse.json({ data: eventDto }, { headers: corsHeaders }),
  ),
  http.post<never, CreateEventDto>(
    `${apiUrl}/v1/staff/event/create`,
    async ({ request }) => {
      const body = await request.json()
      return HttpResponse.json(
        { data: { ...eventDto, ...body, phaseId: body.phaseId ?? null } },
        { status: 201, headers: corsHeaders },
      )
    },
  ),
  // Like the API: answers with the event after the change.
  http.put<{ id: string }, UpdateEventDto>(
    `${apiUrl}/v1/staff/event/update/:id`,
    async ({ request, params }) =>
      HttpResponse.json(
        { data: { ...eventDto, ...(await request.json()), id: params.id } },
        { headers: corsHeaders },
      ),
  ),
  http.post<{ id: string }>(
    `${apiUrl}/v1/staff/event/archive/:id`,
    ({ params }) =>
      HttpResponse.json(
        {
          data: {
            ...eventDto,
            id: params.id,
            archivedAt: '2026-11-02T10:00:00.000Z',
          },
        },
        { headers: corsHeaders },
      ),
  ),
  http.get(`${apiUrl}/v1/staff/event-phase/list`, () =>
    HttpResponse.json(
      { data: [phaseDto, secondPhaseDto] },
      { headers: corsHeaders },
    ),
  ),
  http.post<never, CreateEventPhaseDto>(
    `${apiUrl}/v1/staff/event-phase/create`,
    async ({ request }) =>
      HttpResponse.json(
        { data: { ...secondPhaseDto, ...(await request.json()), position: 3 } },
        { status: 201, headers: corsHeaders },
      ),
  ),
  http.put<{ id: string }, UpdateEventPhaseDto>(
    `${apiUrl}/v1/staff/event-phase/update/:id`,
    async ({ request, params }) =>
      HttpResponse.json(
        { data: { ...phaseDto, ...(await request.json()), id: params.id } },
        { headers: corsHeaders },
      ),
  ),
  // Like the API: positions 1..N follow the order of the ids sent.
  http.put<never, ReorderEventPhasesDto>(
    `${apiUrl}/v1/staff/event-phase/reorder`,
    async ({ request }) => {
      const { phases } = await request.json()
      const byId = new Map(
        [phaseDto, secondPhaseDto].map((phase) => [phase.id, phase]),
      )
      return HttpResponse.json(
        {
          data: phases.map((id, index) => ({
            ...(byId.get(id) ?? phaseDto),
            id,
            position: index + 1,
          })),
        },
        { headers: corsHeaders },
      )
    },
  ),
  http.delete<{ id: string }>(
    `${apiUrl}/v1/staff/event-phase/delete/:id`,
    ({ params }) =>
      HttpResponse.json(
        { data: { ...phaseDto, id: params.id } },
        { headers: corsHeaders },
      ),
  ),
  http.get(`${apiUrl}/v1/staff/team/list`, () =>
    HttpResponse.json(
      {
        data: [teamDto, secondTeamDto],
        total: 2,
        page: 1,
        pageSize: 100,
      },
      { headers: corsHeaders },
    ),
  ),
  http.post<never, CreateTeamDto>(
    `${apiUrl}/v1/staff/team/create`,
    async ({ request }) =>
      HttpResponse.json(
        {
          data: {
            ...(await request.json()),
            id: '5e8d1b3a-9c2f-4a7e-b6d0-2f4a6c8e0b19',
            archivedAt: null,
          },
        },
        { status: 201, headers: corsHeaders },
      ),
  ),
  http.put<{ id: string }, Partial<TeamDto>>(
    `${apiUrl}/v1/staff/team/update/:id`,
    async ({ params, request }) =>
      HttpResponse.json(
        { data: { ...teamDto, ...(await request.json()), id: params.id } },
        { headers: corsHeaders },
      ),
  ),
  http.post<{ id: string }>(
    `${apiUrl}/v1/staff/team/archive/:id`,
    ({ params }) =>
      HttpResponse.json(
        {
          data: {
            ...teamDto,
            id: params.id,
            archivedAt: '2026-11-03T10:00:00.000Z',
          },
        },
        { headers: corsHeaders },
      ),
  ),
  http.get(`${apiUrl}/v1/staff/person-type/list`, () =>
    HttpResponse.json(
      {
        data: personTypeDtos,
        total: personTypeDtos.length,
        page: 1,
        pageSize: 100,
      },
      { headers: corsHeaders },
    ),
  ),
  http.post<never, { name: string }>(
    `${apiUrl}/v1/staff/person-type/create`,
    async ({ request }) =>
      HttpResponse.json(
        {
          data: {
            ...juryTypeDto,
            id: '5b5c8a6e-1f3d-4e7b-9a5c-6d8e1f3b4c55',
            ...(await request.json()),
          },
        },
        { status: 201, headers: corsHeaders },
      ),
  ),
  http.put<{ id: string }, { name: string }>(
    `${apiUrl}/v1/staff/person-type/update/:id`,
    async ({ request, params }) =>
      HttpResponse.json(
        { data: { ...juryTypeDto, ...(await request.json()), id: params.id } },
        { headers: corsHeaders },
      ),
  ),
  http.post<{ id: string }>(
    `${apiUrl}/v1/staff/person-type/archive/:id`,
    ({ params }) =>
      HttpResponse.json(
        {
          data: {
            ...juryTypeDto,
            id: params.id,
            archivedAt: '2026-11-05T12:00:00.000Z',
          },
        },
        { headers: corsHeaders },
      ),
  ),
  http.get(`${apiUrl}/v1/staff/email-template/list`, ({ request }) => {
    const eventId = new URL(request.url).searchParams.get('eventId')
    const overrides =
      eventId === acceptedOverrideDto.eventId ? [acceptedOverrideDto] : []
    return HttpResponse.json(
      { data: [...defaultTemplateDtos, ...overrides] },
      { headers: corsHeaders },
    )
  }),
  http.post<never, CreateEmailTemplateDto>(
    `${apiUrl}/v1/staff/email-template/create`,
    async ({ request }) => {
      const input = await request.json()
      return HttpResponse.json(
        {
          data: {
            ...acceptedDefaultDto,
            id: '7a1e2c3d-4b5f-4a6e-8c7d-9e0f1a2b3c99',
            ...input,
            eventId: input.eventId ?? null,
            personTypeId: input.personTypeId ?? null,
          },
        },
        { status: 201, headers: corsHeaders },
      )
    },
  ),
  http.put<{ id: string }, UpdateEmailTemplateDto>(
    `${apiUrl}/v1/staff/email-template/update/:id`,
    async ({ request, params }) =>
      HttpResponse.json(
        {
          data: {
            ...acceptedDefaultDto,
            ...(await request.json()),
            id: params.id,
          },
        },
        { headers: corsHeaders },
      ),
  ),
  http.delete<{ id: string }>(
    `${apiUrl}/v1/staff/email-template/delete/:id`,
    ({ params }) =>
      HttpResponse.json(
        { data: { ...acceptedOverrideDto, id: params.id } },
        { headers: corsHeaders },
      ),
  ),
  // Fills the variables with the API's sample person and escapes the body, as the real preview does.
  http.post<never, PreviewEmailTemplateDto>(
    `${apiUrl}/v1/staff/email-template/preview`,
    async ({ request }) => {
      const { subject, body } = await request.json()
      const fill = (text: string) =>
        text
          .replaceAll('{{name}}', 'Sample Person')
          .replaceAll('{{eventName}}', 'Sample Event')
          .replaceAll('{{qrCode}}', '[QR code]')
      const escaped = fill(body)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
      return HttpResponse.json(
        {
          data: {
            subject: fill(subject),
            body: escaped.replace(/\n/g, '<br>\n'),
          },
        },
        { status: 201, headers: corsHeaders },
      )
    },
  ),
  http.get(`${apiUrl}/v1/staff/auth/me`, () =>
    HttpResponse.json({ data: meDto }, { headers: corsHeaders }),
  ),
  http.post(
    `${apiUrl}/v1/staff/auth/logout`,
    () => new HttpResponse(null, { status: 204, headers: corsHeaders }),
  ),
]
