import { describe, expect, it } from 'vitest'
import type { EventPermission } from '@hr-event/contracts'
import {
  ROUTE_ACCESS,
  canOpen,
  dashboardRedirect,
  findArea,
  firstOpenArea,
} from '@/shared/lib/route-access'

const volunteer: EventPermission[] = ['events.checkin']
const reviewer: EventPermission[] = ['events.review']
const hr: EventPermission[] = [
  'events.create',
  'events.responses.read',
  'events.email.send',
]

// Every page file under routes/dashboard, turned into its URL (events.$id.tsx -> /dashboard/events/$id).
const dashboardPages = Object.keys(
  import.meta.glob('/src/routes/dashboard/**/*.tsx'),
)
  .map((file) =>
    file
      .replace('/src/routes', '')
      .replace(/\.tsx$/, '')
      .replace(/\./g, '/')
      .replace(/\/index$/, ''),
  )
  .filter((path) => path !== '/dashboard/route' && path !== '/dashboard')

describe('route access', () => {
  it('lets a check-in volunteer open check-in and read settings', () => {
    expect(canOpen('/dashboard/check-in', volunteer)).toBe(true)
    expect(canOpen('/dashboard/events', volunteer)).toBe(false)
    expect(canOpen('/dashboard/settings', volunteer)).toBe(true)
  })

  it('lets HR open every area', () => {
    for (const area of Object.keys(ROUTE_ACCESS)) {
      expect(canOpen(area, hr)).toBe(true)
    }
  })

  it('lets a reviewer open events and read settings, not check-in', () => {
    expect(canOpen('/dashboard/events', reviewer)).toBe(true)
    expect(canOpen('/dashboard/settings', reviewer)).toBe(true)
    expect(canOpen('/dashboard/check-in', reviewer)).toBe(false)
  })

  it('applies the area rule to the pages below it', () => {
    expect(findArea('/dashboard/events/123')).toBe('/dashboard/events')
    expect(canOpen('/dashboard/events/123', volunteer)).toBe(false)
  })

  it('denies a path that has no rule, even to HR', () => {
    expect(canOpen('/dashboard/unknown', hr)).toBe(false)
    expect(canOpen('/dashboard/events-archive', hr)).toBe(false)
  })

  it('denies everything to a member without permissions', () => {
    expect(firstOpenArea([])).toBeUndefined()
  })

  it('finds the first area a member may open', () => {
    expect(firstOpenArea(volunteer)).toBe('/dashboard/check-in')
    expect(firstOpenArea(hr)).toBe('/dashboard/events')
  })

  it('lets the guard open an allowed page', () => {
    expect(dashboardRedirect('/dashboard/events', hr)).toBeUndefined()
  })

  it('sends a volunteer who opens events to check-in', () => {
    expect(dashboardRedirect('/dashboard/events', volunteer)).toBe(
      '/dashboard/check-in',
    )
  })

  it('sends /dashboard itself to the first area the member may open', () => {
    expect(dashboardRedirect('/dashboard', volunteer)).toBe(
      '/dashboard/check-in',
    )
    expect(dashboardRedirect('/dashboard', hr)).toBe('/dashboard/events')
  })

  it('sends a member without permissions to the no-access page', () => {
    expect(dashboardRedirect('/dashboard/events', [])).toBe('/no-access')
  })

  it('has a rule for every dashboard page', () => {
    expect(dashboardPages.length).toBeGreaterThan(0)
    for (const page of dashboardPages) {
      expect(
        findArea(page),
        `${page} needs an entry in ROUTE_ACCESS`,
      ).toBeDefined()
    }
  })
})
