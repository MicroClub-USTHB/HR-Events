import { describe, expect, it } from 'vitest'
import { progressByTeam } from '@/features/people/lib/team-stats'

const kinds = { s1: 'intake', s2: 'accepted', s3: 'rejected', s4: 'waitlisted' }
const person = (id: string, teamId: string | null, stageId: string) => ({
  id,
  name: `P${id}`,
  teamId,
  stageId,
})

describe('progressByTeam', () => {
  it('counts decided members per team and lists the ones still waiting', () => {
    const result = progressByTeam(
      [
        person('1', 't1', 's2'),
        person('2', 't1', 's1'),
        person('3', 't1', 's3'),
        person('4', 't2', 's4'),
        person('5', null, 's2'),
      ],
      kinds,
    )

    expect(result['t1']).toEqual({
      total: 3,
      decided: 2,
      accepted: 1,
      waitlisted: 0,
      rejected: 1,
      waiting: [{ id: '2', name: 'P2' }],
      answered: [
        { id: '1', name: 'P1' },
        { id: '3', name: 'P3' },
      ],
    })
    expect(result['t2']?.waitlisted).toBe(1)
    expect(Object.keys(result)).toEqual(['t1', 't2'])
  })
})
