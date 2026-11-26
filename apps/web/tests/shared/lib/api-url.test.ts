import { describe, expect, it } from 'vitest'
import { apiUrl } from '@/shared/lib/api-url'

describe('apiUrl', () => {
  it('keeps the /api prefix of a production base URL', () => {
    expect(apiUrl('/v1/public/auth/login', 'https://hr.example.com/api')).toBe(
      'https://hr.example.com/api/v1/public/auth/login',
    )
  })

  it('works for a base without a path (local development)', () => {
    expect(apiUrl('/v1/public/auth/login', 'http://localhost:4000')).toBe(
      'http://localhost:4000/v1/public/auth/login',
    )
  })

  it('does not double the slashes between base and path', () => {
    expect(apiUrl('v1/x', 'https://hr.example.com/api/')).toBe(
      'https://hr.example.com/api/v1/x',
    )
    expect(apiUrl('/v1/x', 'https://hr.example.com/api/')).toBe(
      'https://hr.example.com/api/v1/x',
    )
  })
})
