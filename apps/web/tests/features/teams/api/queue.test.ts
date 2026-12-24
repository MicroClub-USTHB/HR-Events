import { describe, expect, it } from 'vitest'
import { decidedTeams, filterTeams } from '@/features/teams/lib/queue'
import type { Team } from '@/features/teams/types'

const team = (id: string, name: string): Team => ({
  id,
  eventId: 'e',
  name,
  description: '',
  archived: false,
  approved: true,
})
const teams = [
  team('a', 'Robo Warriors'),
  team('b', 'Alpha'),
  team('c', 'Empty'),
]
const progress = {
  a: { total: 3, decided: 3, accepted: 3, waitlisted: 0, rejected: 0 },
  b: { total: 2, decided: 1, accepted: 1, waitlisted: 0, rejected: 0 },
}

describe('team queue', () => {
  it('searches by name in any case', () => {
    expect(
      filterTeams(teams, progress, 'ROBO', 'all').map((t) => t.id),
    ).toEqual(['a'])
  })

  it('shows teams that still need a decision, or are fully decided', () => {
    expect(
      filterTeams(teams, progress, '', 'waiting').map((t) => t.id),
    ).toEqual(['b'])
    expect(
      filterTeams(teams, progress, '', 'decided').map((t) => t.id),
    ).toEqual(['a'])
  })

  it('counts the fully decided teams out of those with members', () => {
    expect(decidedTeams(teams, progress)).toEqual({ done: 1, withMembers: 2 })
  })
})
