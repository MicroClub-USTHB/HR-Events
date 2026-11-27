import { statusOfKind } from './team-status'
import type { MemberStatus } from './team-status'

/** How far one team's review is: who is in it and how many have an answer. */
export interface TeamProgress {
  total: number
  /** Accepted, waitlisted, rejected or checked in. */
  decided: number
  accepted: number
  waitlisted: number
  rejected: number
  /** The members nobody decided yet, for a decision on the whole team. */
  waiting: { id: string; name: string }[]
  /** The members with an answer, for sending the whole team back to review. */
  answered: { id: string; name: string }[]
}

interface Placed {
  id: string
  name: string
  teamId: string | null
  stageId: string
}

/** The progress of every team that has members, from the event's people and the kind of each workflow stage. */
export function progressByTeam(
  people: Placed[],
  stageKinds: Record<string, string>,
): Record<string, TeamProgress> {
  const result: Record<string, TeamProgress> = {}
  for (const person of people) {
    if (person.teamId === null) {
      continue
    }
    const team = (result[person.teamId] ??= {
      total: 0,
      decided: 0,
      accepted: 0,
      waitlisted: 0,
      rejected: 0,
      waiting: [],
      answered: [],
    })
    const status: MemberStatus = statusOfKind(stageKinds[person.stageId])
    team.total += 1
    if (status === 'review') {
      team.waiting.push({ id: person.id, name: person.name })
      continue
    }
    team.decided += 1
    team.answered.push({ id: person.id, name: person.name })
    if (status === 'accepted' || status === 'attended') {
      team.accepted += 1
    } else if (status === 'waitlisted') {
      team.waitlisted += 1
    } else {
      team.rejected += 1
    }
  }
  return result
}
