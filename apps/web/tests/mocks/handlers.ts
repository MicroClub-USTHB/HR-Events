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
  AssignEventPersonTeamDto,
  CreateTeamDto,
  DiscordDto,
  DiscordLayoutDto,
  EventPersonDto,
  PersonMismatchDto,
  PersonTypeDto,
  ResolvedPersonMismatchDto,
  ReorderEventPhasesDto,
  TeamDto,
  UpdateEventDto,
  UpdateEmailTemplateDto,
  UpdateEventPersonDto,
  UpdateEventPhaseDto,
} from '@hr-event/contracts'

import {
  mockDecideResponseDto,
  mockReviewDecisionDto,
  mockSubmissionDetailDto,
} from './review'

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

// Two event persons of eventDto: a participant in Team Alpha and a staff member without a team.
export const participantPersonDto: EventPersonDto = {
  eventPersonId: '8a1c3e5f-2b4d-4f6a-8c0e-1a3c5e7f9b21',
  personId: '9b2d4f6a-3c5e-4a7b-9d1f-2b4d6f8a0c32',
  eventId: eventDto.id,
  typeId: participantTypeDto.id,
  workflowId: 'a1c3e5f7-4d6b-4b8c-8e2a-3c5e7a9b1d43',
  stageId: 'b2d4f6a8-5e7c-4c9d-9f3b-4d6f8b0c2e54',
  teamId: teamDto.id,
  sourceSubmissionId: null,
  addedBy: null,
  name: 'Amina K.',
  email: 'amina@example.com',
  discordId: '234567890123456789',
  organization: null,
  phone: null,
  hasUnresolvedMismatch: false,
}

export const staffPersonDto: EventPersonDto = {
  eventPersonId: 'c3e5a7b9-6f8d-4d0e-8a4c-5e7a9c1d3f65',
  personId: 'd4f6b8c0-7a9e-4e1f-9b5d-6f8b0d2e4a76',
  eventId: eventDto.id,
  typeId: staffTypeDto.id,
  workflowId: 'e5a7c9d1-8b0f-4f2a-8c6e-7a9c1e3f5b87',
  stageId: 'f6b8d0e2-9c1a-4a3b-9d7f-8b0d2f4a6c98',
  teamId: null,
  sourceSubmissionId: null,
  addedBy: '123456789012345678',
  name: 'Yanis R.',
  email: 'yanis@example.com',
  discordId: '345678901234567890',
  organization: 'Micro Club',
  phone: '+213 555 00 00 00',
  hasUnresolvedMismatch: false,
}

export const eventPersonDtos = [participantPersonDto, staffPersonDto]

// The participant's Discord ID matched the staff member and their email a person who is not in eventDto.
// The default list handler answers none; a test serves this one with server.use.
export const mismatchDto: PersonMismatchDto = {
  id: '1d3f5b7a-0c2e-4e4a-8b6d-9e1f3a5c7b09',
  eventId: eventDto.id,
  source: 'submission',
  firstSeenAt: '2026-11-06T10:00:00.000Z',
  lastSeenAt: '2026-11-06T10:00:00.000Z',
  resolvedAt: null,
  resolvedBy: null,
  dismissed: false,
  keptPerson: {
    personId: participantPersonDto.personId,
    eventPersonId: participantPersonDto.eventPersonId,
    name: participantPersonDto.name,
    email: participantPersonDto.email,
    discordId: participantPersonDto.discordId,
    organization: null,
  },
  otherPerson: {
    personId: '2e4a6c8b-1d3f-4f5b-9c7e-0f2a4b6d8c10',
    eventPersonId: null,
    name: 'Amina Kaci',
    email: 'amina.kaci@example.com',
    discordId: null,
    organization: 'USTHB',
  },
}

// A linked Discord with nothing created in it yet (the API answers null for an event with no Discord).
export const discordDto: DiscordDto = {
  eventId: eventDto.id,
  guildId: '900000000000000001',
  inviteUrl: null,
  categoryId: null,
  scheduledEventId: null,
  provisionedAt: null,
  categories: [],
  roles: [],
}

export const provisionedDiscordDto: DiscordDto = {
  ...discordDto,
  inviteUrl: 'https://discord.gg/abc123',
  categoryId: '910000000000000002',
  provisionedAt: '2026-11-25T10:00:00.000Z',
  categories: [
    {
      id: '910000000000000002',
      name: 'Hackathon 2026',
      channels: [
        { id: '920000000000000003', name: 'announcements', type: 'text' },
        { id: '920000000000000004', name: 'voice-room', type: 'voice' },
      ],
    },
  ],
  roles: [{ id: '930000000000000005', name: 'Participant' }],
}

export const discordLayoutDto: DiscordLayoutDto = {
  id: '2c71a3e4-5b6c-4d7e-8f90-a1b2c3d4e5f6',
  name: 'Hackathon',
  definition: {
    categories: [
      {
        name: '{event}',
        channels: [
          { name: 'announcements', type: 'text' },
          { name: 'voice-room', type: 'voice' },
        ],
      },
    ],
    roles: [{ name: 'Participant', color: 0x5865f2 }, { name: 'Mentor' }],
  },
  updatedBy: 'Sara B.',
  updatedAt: '2026-11-08T09:00:00.000Z',
}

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
  http.get(`${apiUrl}/v1/staff/person/list`, () =>
    HttpResponse.json(
      {
        data: eventPersonDtos,
        total: eventPersonDtos.length,
        page: 1,
        pageSize: 20,
      },
      { headers: corsHeaders },
    ),
  ),
  http.get<{ id: string }>(
    `${apiUrl}/v1/staff/person/get/:id`,
    ({ params }) => {
      const found = eventPersonDtos.find(
        (person) => person.eventPersonId === params.id,
      )
      return found
        ? HttpResponse.json({ data: found }, { headers: corsHeaders })
        : HttpResponse.json(
            { statusCode: 51204, message: 'Event person not found' },
            { status: 404, headers: corsHeaders },
          )
    },
  ),
  http.put<{ id: string }, UpdateEventPersonDto>(
    `${apiUrl}/v1/staff/person/update/:id`,
    async ({ params, request }) =>
      HttpResponse.json(
        {
          data: {
            ...participantPersonDto,
            ...(await request.json()),
            eventPersonId: params.id,
          },
        },
        { headers: corsHeaders },
      ),
  ),
  http.put<{ id: string }, AssignEventPersonTeamDto>(
    `${apiUrl}/v1/staff/person/assign-team/:id`,
    async ({ params, request }) =>
      HttpResponse.json(
        {
          data: {
            ...participantPersonDto,
            ...(await request.json()),
            eventPersonId: params.id,
          },
        },
        { headers: corsHeaders },
      ),
  ),
  http.get(`${apiUrl}/v1/staff/person/mismatch/list`, () =>
    HttpResponse.json(
      { data: [], total: 0, page: 1, pageSize: 10 },
      { headers: corsHeaders },
    ),
  ),
  http.put<{ action: string; id: string }>(
    `${apiUrl}/v1/staff/person/mismatch/:action/:id`,
    ({ params }) =>
      HttpResponse.json(
        {
          data: {
            id: params.id,
            keptPersonId: mismatchDto.keptPerson.personId,
            otherPersonId: mismatchDto.otherPerson.personId,
            eventId: mismatchDto.eventId,
            resolvedAt: '2026-11-07T10:00:00.000Z',
            resolvedBy: meDto.discordId,
            dismissed: params.action === 'dismiss',
          } satisfies ResolvedPersonMismatchDto,
        },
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
  // By default an event has no Discord; a test overrides it with server.use(...).
  http.get(`${apiUrl}/v1/staff/discord/get/:eventId`, () =>
    HttpResponse.json({ data: null }, { headers: corsHeaders }),
  ),
  http.get(`${apiUrl}/v1/staff/discord-layout/list`, () =>
    HttpResponse.json(
      { data: [discordLayoutDto], total: 1, page: 1, pageSize: 100 },
      { headers: corsHeaders },
    ),
  ),
  http.get(`${apiUrl}/v1/staff/review/list`, () =>
    HttpResponse.json(
      {
        data: [mockReviewDecisionDto],
        total: 1,
        page: 1,
        pageSize: 20,
      },
      { headers: corsHeaders },
    ),
  ),
  http.post(`${apiUrl}/v1/staff/review/decide`, () =>
    HttpResponse.json(
      { data: mockDecideResponseDto },
      { headers: corsHeaders },
    ),
  ),
  http.post(`${apiUrl}/v1/staff/review/decide-bulk`, () =>
    HttpResponse.json(
      {
        data: {
          results: [{ ok: true, decision: mockDecideResponseDto }],
        },
      },
      { headers: corsHeaders },
    ),
  ),
  http.post(`${apiUrl}/v1/staff/review/add-directly`, () =>
    HttpResponse.json(
      { data: mockDecideResponseDto },
      { status: 201, headers: corsHeaders },
    ),
  ),
  http.get(`${apiUrl}/v1/staff/submission/get/:id`, () =>
    HttpResponse.json(
      { data: mockSubmissionDetailDto },
      { headers: corsHeaders },
    ),
  ),
]
