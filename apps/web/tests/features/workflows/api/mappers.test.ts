import { describe, expect, it } from 'vitest'
import {
  toStageTransition,
  toWorkflow,
  toWorkflowError,
} from '@/features/workflows/api/mappers'
import { ApiError } from '@/shared/types'
import { transitionDtos, workflowDto } from '../fixtures'

describe('toWorkflow', () => {
  it('keeps the wire fields and sorts the stages by position', () => {
    const workflow = toWorkflow(workflowDto)
    expect(workflow).toMatchObject({
      id: workflowDto.id,
      eventId: workflowDto.eventId,
      name: 'Participants',
      personTypeId: workflowDto.personTypeId,
      isDefault: false,
    })
    expect(workflow.stages.map((s) => s.name)).toEqual([
      'Registered',
      'Screening',
      'Accepted',
      'Attended',
    ])
    expect(workflow.stages[0]).toEqual({
      id: workflowDto.stages[1]?.id,
      workflowId: workflowDto.id,
      name: 'Registered',
      kind: 'intake',
      position: 1,
    })
  })
})

describe('toStageTransition', () => {
  it('turns the date into a Date', () => {
    const [first] = transitionDtos
    if (!first) {
      throw new Error('fixture missing')
    }
    const move = toStageTransition(first)
    expect(move.at).toEqual(new Date('2026-11-02T10:00:00.000Z'))
    expect(move.fromStageId).toBeNull()
    expect(move.reason).toBeNull()
  })
})

describe('toWorkflowError', () => {
  const apiError = (status: number, body?: unknown) =>
    new ApiError(status, 'Request failed', body)

  it('words each invariant by its statusCode', () => {
    expect(toWorkflowError(apiError(409, { statusCode: 51304 })).message).toBe(
      'A review stage is required for staff and participants: keep at least one.',
    )
    expect(toWorkflowError(apiError(409, { statusCode: 51305 })).message).toBe(
      'People are still in this stage. Move them to another stage first.',
    )
    expect(toWorkflowError(apiError(409, { statusCode: 51302 })).message).toBe(
      'Every workflow needs exactly one intake stage: it cannot be deleted or given another kind.',
    )
    expect(toWorkflowError(apiError(409, { statusCode: 51002 })).message).toBe(
      'This event is archived: its workflows can no longer change.',
    )
  })

  it('puts a field error under its field', () => {
    expect(toWorkflowError(apiError(409, { statusCode: 51309 }))).toEqual({
      message: 'A workflow with this name already exists here.',
      fields: { name: 'A workflow with this name already exists here.' },
    })
    expect(
      toWorkflowError(apiError(409, { statusCode: 51310 })).fields,
    ).toEqual({
      personTypeId: 'This person type already has a default workflow.',
    })
  })

  it('attaches invalid-input errors (400) to their fields', () => {
    expect(
      toWorkflowError(
        apiError(400, {
          statusCode: 400,
          errors: [
            { path: 'name', message: 'Too long' },
            { path: 'name', message: 'Second message' },
          ],
        }),
      ),
    ).toEqual({
      message: 'Check the highlighted fields.',
      fields: { name: 'Too long' },
    })
  })

  it('words a refusal, a network failure and anything else', () => {
    expect(toWorkflowError(apiError(403)).message).toBe(
      'You do not have permission to do this.',
    )
    expect(toWorkflowError(apiError(0)).message).toBe(
      'The server cannot be reached. Check your connection, then retry.',
    )
    expect(toWorkflowError(new Error('boom')).message).toBe(
      'Something went wrong. Try again.',
    )
  })
})
