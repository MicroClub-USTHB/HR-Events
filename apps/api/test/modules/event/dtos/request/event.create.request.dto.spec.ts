import { EventCreateRequestSchema } from '@modules/event/dtos/request/event.create.request.dto';
import { EventDescriptionMaxLength } from '@modules/event/constants/event.constant';

const validBody = {
    name: 'Hackathon',
    startsAt: '2026-11-01T09:00:00.000Z',
    endsAt: '2026-11-01T18:00:00.000Z',
    location: 'USTHB',
    description: '',
    phaseId: '1a043186-fdd7-4d02-9bb7-9ac2f5b030db',
};

describe('EventCreateRequestSchema', () => {
    it('accepts a full body and trims its strings', () => {
        const parsed = EventCreateRequestSchema.parse({
            ...validBody,
            name: '  Hackathon  ',
        });
        expect(parsed.name).toBe('Hackathon');
        expect(parsed.phaseId).toBe(validBody.phaseId);
    });

    it('transforms the dates into Date values', () => {
        const parsed = EventCreateRequestSchema.parse(validBody);
        expect(parsed.startsAt).toEqual(new Date('2026-11-01T09:00:00.000Z'));
        expect(parsed.endsAt).toEqual(new Date('2026-11-01T18:00:00.000Z'));
    });

    it('defaults the description to an empty string', () => {
        const { description: _omitted, ...withoutDescription } = validBody;
        const parsed = EventCreateRequestSchema.parse(withoutDescription);
        expect(parsed.description).toBe('');
    });

    it('rejects a description longer than the bound', () => {
        const description = 'a'.repeat(EventDescriptionMaxLength + 1);
        expect(() =>
            EventCreateRequestSchema.parse({ ...validBody, description }),
        ).toThrow();
    });

    it('accepts a body without a phaseId', () => {
        const { phaseId: _omitted, ...withoutPhase } = validBody;
        expect(
            EventCreateRequestSchema.parse(withoutPhase).phaseId,
        ).toBeUndefined();
    });

    it('rejects a phaseId that is not a uuid', () => {
        expect(() =>
            EventCreateRequestSchema.parse({
                ...validBody,
                phaseId: 'ideation',
            }),
        ).toThrow();
    });

    it('rejects a null phaseId', () => {
        expect(() =>
            EventCreateRequestSchema.parse({ ...validBody, phaseId: null }),
        ).toThrow();
    });
});
