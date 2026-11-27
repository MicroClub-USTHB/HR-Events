import { describe, expect, it } from 'vitest'
import {
  curlExample,
  definitionUrl,
  pythonExample,
  sampleBody,
  submitUrl,
} from '@/features/forms/lib/endpoint'
import type { FormField } from '@/features/forms'

function field(overrides: Partial<FormField>): FormField {
  return {
    id: crypto.randomUUID(),
    formId: 'form',
    key: 'name',
    type: 'short_text',
    label: 'Name',
    helpText: null,
    required: false,
    options: [],
    settings: null,
    position: 1,
    reserved: false,
    ...overrides,
  }
}

const fields = [
  field({ key: 'discord_id', reserved: true, type: 'short_text' }),
  field({ key: 'email', type: 'email' }),
  field({ key: 'phone', type: 'phone' }),
  field({ key: 'team', type: 'team' }),
  field({ key: 'track', type: 'dropdown', options: ['AI', 'Web'] }),
  field({ key: 'tools', type: 'multiple_choice', options: ['Git', 'Docker'] }),
  field({ key: 'bio', type: 'long_text' }),
]

describe('form URL helpers', () => {
  it('builds the submit and fields URLs from the slug', () => {
    expect(submitUrl('hackathon-2026')).toMatch(
      /\/v1\/public\/submission\/submit\/hackathon-2026$/,
    )
    expect(definitionUrl('hackathon-2026')).toMatch(
      /\/v1\/public\/form\/get\/hackathon-2026$/,
    )
  })

  it('samples one answer per field, keyed like the real submission', () => {
    expect(sampleBody({ fields })).toEqual({
      answers: {
        discord_id: '123456789012345678',
        email: 'name@example.com',
        phone: '+213555000000',
        team: 'Team Alpha',
        track: 'AI',
        tools: ['Git'],
        bio: 'A longer answer.',
      },
    })
  })

  it('writes a curl example that posts the sample body as JSON', () => {
    const code = curlExample({ slug: 'hackathon-2026', fields })

    expect(code).toContain("curl -X POST '")
    expect(code).toContain("-H 'Content-Type: application/json'")
    expect(code).toContain('"email":"name@example.com"')
  })

  it('writes a Python example that posts the sample body as JSON', () => {
    const code = pythonExample({ slug: 'hackathon-2026', fields })

    expect(code).toContain('import requests')
    expect(code).toContain('requests.post(')
    expect(code).toContain('"team": "Team Alpha"')
  })
})
