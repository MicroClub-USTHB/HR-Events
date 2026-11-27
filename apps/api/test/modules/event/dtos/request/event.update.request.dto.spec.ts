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

    it('accepts an empty patch', () => {
        expect(EventUpdateRequestSchema.parse({})).toEqual({});
    });

    it('transforms a provided start into a Date value', () => {
        const parsed = EventUpdateRequestSchema.parse({
            startsAt: '2026-11-01T09:00:00.000Z',
        });
        expect(parsed.startsAt).toEqual(new Date('2026-11-01T09:00:00.000Z'));
    });
});
