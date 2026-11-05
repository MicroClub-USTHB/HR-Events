import { StaffCreateRequestSchema } from '@modules/staff/dtos/request/staff.create.request.dto';

const eventId = 'd3f4b1c5-4e88-4a12-8a58-8e2e04e78a51';
const discordId = '412345678901234567';

describe('StaffCreateRequestSchema', () => {
    it('accepts a valid body and trims the department', () => {
        expect(
            StaffCreateRequestSchema.parse({
                eventId,
                discordId,
                department: '  Logistics  ',
            }),
        ).toEqual({ eventId, discordId, department: 'Logistics' });
    });

    it.each([
        ['missing department', { eventId, discordId }],
        ['blank department', { eventId, discordId, department: '   ' }],
        [
            'department over 100 characters',
            { eventId, discordId, department: 'x'.repeat(101) },
        ],
        [
            'malformed discord id',
            { eventId, discordId: 'abc', department: 'Design' },
        ],
        [
            'non-uuid event id',
            { eventId: 'nope', discordId, department: 'Design' },
        ],
    ])('rejects %s', (_label, body) => {
        expect(StaffCreateRequestSchema.safeParse(body).success).toBe(false);
    });

    it('accepts a department of exactly 100 characters', () => {
        expect(
            StaffCreateRequestSchema.safeParse({
                eventId,
                discordId,
                department: 'x'.repeat(100),
            }).success,
        ).toBe(true);
    });
});
