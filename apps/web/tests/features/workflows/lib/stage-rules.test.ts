import { describe, expect, it } from 'vitest'
import { toWorkflow } from '@/features/workflows/api/mappers'
import {
  deleteBlockReason,
  isKindUnavailable,
  kindChangeBlockReason,
  reorderStageIds,
} from '@/features/workflows/lib/stage-rules'
import { guestType, participantType, workflowDto } from '../fixtures'

const workflow = toWorkflow(workflowDto)
const byKind = (kind: string) => {
  const stage = workflow.stages.find((s) => s.kind === kind)
  if (!stage) {
    throw new Error(`no ${kind} stage`)
  }
  return stage
}

describe('deleteBlockReason', () => {
  it('blocks a stage that holds people, with the count', () => {
    expect(
      deleteBlockReason(byKind('accepted'), workflow, participantType, 3),
    ).toBe('3 people are in this stage. Move them to another stage first.')
    expect(
      deleteBlockReason(byKind('accepted'), workflow, participantType, 1),
    ).toBe('1 person is in this stage. Move them to another stage first.')
  })

  it('blocks the intake stage and the last required review stage', () => {
    expect(
      deleteBlockReason(byKind('intake'), workflow, participantType, 0),
    ).toBe('Every workflow needs its intake stage.')
    expect(
      deleteBlockReason(byKind('review'), workflow, participantType, 0),
    ).toBe('A review stage is required for participant.')
  })

  it('lets a review stage go for a type that does not need one', () => {
    expect(
      deleteBlockReason(byKind('review'), workflow, guestType, 0),
    ).toBeUndefined()
  })

  it('allows an empty ordinary stage, even while the count is unknown', () => {
    expect(
      deleteBlockReason(
        byKind('accepted'),
        workflow,
        participantType,
        undefined,
      ),
    ).toBeUndefined()
  })
})

describe('kindChangeBlockReason', () => {
  it('keeps the kind of the intake stage and of the last required review', () => {
    expect(
      kindChangeBlockReason(byKind('intake'), workflow, guestType),
    ).toBeDefined()
    expect(
      kindChangeBlockReason(byKind('review'), workflow, participantType),
    ).toBe('A review stage is required for participant.')
    expect(
      kindChangeBlockReason(byKind('accepted'), workflow, participantType),
    ).toBeUndefined()
  })
})

describe('isKindUnavailable', () => {
  it('refuses a second intake stage only', () => {
    expect(isKindUnavailable('intake', workflow)).toBe(true)
    expect(isKindUnavailable('intake', workflow, byKind('intake').id)).toBe(
      false,
    )
    expect(isKindUnavailable('checkpoint', workflow)).toBe(false)
  })
})

describe('reorderStageIds', () => {
  it('puts the dragged stage where the target stood', () => {
    const ids = workflow.stages.map((s) => s.id)
    expect(reorderStageIds(workflow.stages, ids[1], ids[3])).toEqual([
      ids[0],
      ids[2],
      ids[3],
      ids[1],
    ])
    expect(reorderStageIds(workflow.stages, ids[2], ids[0])).toEqual([
      ids[2],
      ids[0],
      ids[1],
      ids[3],
    ])
  })

  it('does nothing when dropped on itself or on an unknown stage', () => {
    const ids = workflow.stages.map((s) => s.id)
    expect(reorderStageIds(workflow.stages, ids[1], ids[1])).toBeUndefined()
    expect(reorderStageIds(workflow.stages, ids[1], 'gone')).toBeUndefined()
  })
})
