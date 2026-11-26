import { PersonIdentityMismatchListRequestSchema } from '@modules/person/dtos/request/person.identity-mismatch.list.request.dto';

const eventId = 'd3f4b1c5-4e88-4a12-8a58-8e2e04e78a51';

describe('PersonIdentityMismatchListRequestSchema', () => {
    it('lists unresolved mismatches by default', () => {
        expect(
            PersonIdentityMismatchListRequestSchema.parse({ eventId }),
        ).toMatchObject({ eventId, resolved: false, page: 1 });
    });

    it('reads resolved=true', () => {
        expect(
            PersonIdentityMismatchListRequestSchema.parse({
                eventId,
                resolved: 'true',
            }).resolved,
        ).toBe(true);
    });

    it('rejects a missing event and a non-boolean resolved', () => {
        expect(
            PersonIdentityMismatchListRequestSchema.safeParse({}).success,
        ).toBe(false);
        expect(
            PersonIdentityMismatchListRequestSchema.safeParse({
                eventId,
                resolved: 'yes',
            }).success,
        ).toBe(false);
    });
});
