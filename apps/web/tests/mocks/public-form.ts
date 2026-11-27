import type { PublicFormDto, PublicFormFieldDto } from '@hr-event/contracts'

// Public form fixtures typed with the contract, so a contract change breaks the tests (scope S7, S8).

const field = (
  id: string,
  position: number,
  overrides: Partial<PublicFormFieldDto> &
    Pick<PublicFormFieldDto, 'key' | 'type' | 'label'>,
): PublicFormFieldDto => ({
  id,
  key: overrides.key,
  type: overrides.type,
  label: overrides.label,
  helpText: overrides.helpText ?? null,
  required: overrides.required ?? false,
  options: overrides.options ?? null,
  settings: overrides.settings ?? null,
  position,
})

export const publicFormFieldDtos: PublicFormFieldDto[] = [
  field('9c1e2f3a-0000-4000-8000-000000000008', 8, {
    key: 'level',
    type: 'dropdown',
    label: 'Level',
    options: ['Beginner', 'Advanced'],
  }),
  field('9c1e2f3a-0000-4000-8000-000000000001', 1, {
    key: 'discord_id',
    type: 'short_text',
    label: 'Discord ID',
    required: true,
    helpText: 'Your Discord snowflake, 17 to 20 digits.',
  }),
  field('9c1e2f3a-0000-4000-8000-000000000005', 5, {
    key: 'workshops',
    type: 'multiple_choice',
    label: 'Workshops',
    options: ['React', 'Testing'],
  }),
  field('9c1e2f3a-0000-4000-8000-000000000002', 2, {
    key: 'name',
    type: 'short_text',
    label: 'Name',
    required: true,
  }),
  field('9c1e2f3a-0000-4000-8000-000000000006', 6, {
    key: 'phone',
    type: 'phone',
    label: 'Phone',
  }),
  field('9c1e2f3a-0000-4000-8000-000000000003', 3, {
    key: 'email',
    type: 'email',
    label: 'Email',
    required: true,
  }),
  field('9c1e2f3a-0000-4000-8000-000000000007', 7, {
    key: 'bio',
    type: 'long_text',
    label: 'About you',
  }),
  field('9c1e2f3a-0000-4000-8000-000000000004', 4, {
    key: 'track',
    type: 'single_choice',
    label: 'Track',
    required: true,
    options: ['Web', 'AI'],
  }),
]

export const publicFormDto: PublicFormDto = {
  id: '8b0d1e2f-0000-4000-8000-000000000001',
  name: 'Hackathon registration',
  description: 'Register your team for the hackathon.',
  slug: 'hackathon-2026',
  fields: publicFormFieldDtos,
}
