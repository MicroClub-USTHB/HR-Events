import { describe, expect, it } from 'vitest'
import {
  resolveTemplate,
  templatesOf,
} from '@/features/email-templates/lib/resolve'
import type { EmailTemplate } from '@/features/email-templates'

const EVENT = 'event-1'
const TYPE = 'type-jury'

const template = (
  id: string,
  eventId: string | null,
  personTypeId: string | null,
  kind: EmailTemplate['kind'] = 'accepted',
): EmailTemplate => ({
  id,
  eventId,
  personTypeId,
  kind,
  subject: id,
  body: id,
  updatedBy: '1',
})

const defaultAll = template('default', null, null)
const defaultType = template('default-type', null, TYPE)
const eventAll = template('event', EVENT, null)
const eventType = template('event-type', EVENT, TYPE)

describe('resolveTemplate', () => {
  it('picks the most specific template, as the API does', () => {
    const all = [defaultAll, defaultType, eventAll, eventType]
    expect(resolveTemplate(all, EVENT, 'accepted', TYPE)).toBe(eventType)
    expect(resolveTemplate(all, EVENT, 'accepted', null)).toBe(eventAll)
    expect(
      resolveTemplate(
        [defaultAll, defaultType, eventAll],
        EVENT,
        'accepted',
        TYPE,
      ),
    ).toBe(eventAll)
    expect(
      resolveTemplate([defaultAll, defaultType], EVENT, 'accepted', TYPE),
    ).toBe(defaultType)
    expect(
      resolveTemplate([defaultAll, defaultType], EVENT, 'accepted', 'other'),
    ).toBe(defaultAll)
  })

  it('ignores other kinds and other events', () => {
    expect(
      resolveTemplate(
        [
          template('x', 'other-event', null),
          template('y', null, null, 'rejected'),
        ],
        EVENT,
        'accepted',
        null,
      ),
    ).toBeUndefined()
  })
})

describe('templatesOf', () => {
  it('keeps one scope and kind, the every-type template first', () => {
    const all = [defaultType, eventType, defaultAll, eventAll]
    expect(templatesOf(all, null, 'accepted')).toEqual([
      defaultAll,
      defaultType,
    ])
    expect(templatesOf(all, EVENT, 'accepted')).toEqual([eventAll, eventType])
    expect(templatesOf(all, EVENT, 'rejected')).toEqual([])
  })
})
