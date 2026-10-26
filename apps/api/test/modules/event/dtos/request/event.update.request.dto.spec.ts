import { EventUpdateRequestSchema } from '@modules/event/dtos/request/event.update.request.dto';
import { EventDescriptionMaxLength } from '@modules/event/constants/event.constant';

describe('EventUpdateRequestSchema', () => {
    it('keeps omitted fields undefined instead of injecting defaults', () => {
        const parsed = EventUpdateRequestSchema.parse({ name: 'New name' });
        expect(parsed).toEqual({ name: 'New name' });
        expect(parsed.description).toBeUndefined();
    });

    it('still trims and bounds a provided description', () => {
        const parsed = EventUpdateRequestSchema.parse({
            description: '  story  ',
        });
        expect(parsed.description).toBe('story');
        expect(() =>
            EventUpdateRequestSchema.parse({
                description: 'a'.repeat(EventDescriptionMaxLength + 1),
            }),
        ).toThrow();
    });

    it('accepts a patch without a phaseId', () => {
        expect(EventUpdateRequestSchema.parse({})).toEqual({});
    });

    it('rejects a null phaseId so a patch cannot clear the phase', () => {
        expect(() =>
            EventUpdateRequestSchema.parse({ phaseId: null }),
        ).toThrow();
    });

    it('rejects a phaseId that is not a uuid', () => {
        expect(() =>
            EventUpdateRequestSchema.parse({ phaseId: 'ideation' }),
        ).toThrow();
    });

    it('accepts a patch that changes the phase', () => {
        const phaseId = '1a043186-fdd7-4d02-9bb7-9ac2f5b030db';
        expect(EventUpdateRequestSchema.parse({ phaseId })).toEqual({
            phaseId,
        });
    });

    it('transforms a provided start into a Date value', () => {
        const parsed = EventUpdateRequestSchema.parse({
            startsAt: '2026-11-01T09:00:00.000Z',
        });
        expect(parsed.startsAt).toEqual(new Date('2026-11-01T09:00:00.000Z'));
    });
});
