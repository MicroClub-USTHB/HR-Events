import type { FormDetailDto, FormFieldDto } from '@hr-event/contracts'
import { eventDto } from './handlers'

// Form fixtures typed with the contract, so a contract change breaks the tests (scope S7).

export const discordFieldDto: FormFieldDto = {
  id: '6f1a2b3c-0000-4000-8000-000000000001',
  formId: '5e0a1b2c-0000-4000-8000-000000000001',
  key: 'discord_id',
  type: 'short_text',
  label: 'Discord ID',
  helpText: null,
  required: true,
  options: null,
  settings: null,
  position: 1,
  createdAt: '2026-11-01T09:00:00.000Z',
  updatedAt: '2026-11-01T09:00:00.000Z',
}

export const trackFieldDto: FormFieldDto = {
  id: '6f1a2b3c-0000-4000-8000-000000000002',
  formId: '5e0a1b2c-0000-4000-8000-000000000001',
  key: 'track',
  type: 'single_choice',
  label: 'Track',
  helpText: 'Pick the track you want to compete in.',
  required: true,
  options: ['Web', 'AI'],
  settings: null,
  position: 2,
  createdAt: '2026-11-01T09:05:00.000Z',
  updatedAt: '2026-11-01T09:05:00.000Z',
}

export const draftFormDto: FormDetailDto = {
  id: '5e0a1b2c-0000-4000-8000-000000000001',
  eventId: eventDto.id,
  workflowId: '4d9f0a1b-0000-4000-8000-000000000001',
  purpose: 'registration',
  name: 'Hackathon registration',
  description: 'Register your team',
  slug: 'hackathon-2026',
  status: 'draft',
  webhookLinked: false,
  webhookGoneAt: null,
  archivedAt: null,
  createdAt: '2026-11-01T09:00:00.000Z',
  updatedAt: '2026-11-01T09:05:00.000Z',
  // Sent out of order on purpose: the mapper sorts by position.
  fields: [trackFieldDto, discordFieldDto],
}
