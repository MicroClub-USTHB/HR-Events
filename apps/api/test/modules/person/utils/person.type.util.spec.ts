import type { IPersonType } from '@modules/person/interfaces/person.type.interface';
import { PersonTypeUtil } from '@modules/person/utils/person.type.util';

describe('PersonTypeUtil', () => {
    it('maps a row to its wire DTO', () => {
        const personType: IPersonType = {
            id: '9a41c1b0-1c9a-4b0d-8d0e-6f2a3b4c5d6e',
            name: 'Speaker',
            position: 8,
            isBuiltin: false,
            archivedAt: null,
            createdAt: new Date('2026-01-01T00:00:00Z'),
            updatedAt: new Date('2026-01-01T00:00:00Z'),
        };

        expect(new PersonTypeUtil().mapDto(personType)).toEqual({
            id: personType.id,
            name: 'Speaker',
            isBuiltin: false,
            archivedAt: null,
        });
    });

    it('formats an archived timestamp as an ISO string', () => {
        const personType: IPersonType = {
            id: '2f7d8e6a-4c1b-4a2e-9f3d-1e2b3c4d5e6f',
            name: 'Jury',
            position: 3,
            isBuiltin: false,
            archivedAt: new Date('2026-02-03T04:05:06.000Z'),
            createdAt: new Date('2026-01-01T00:00:00Z'),
            updatedAt: new Date('2026-01-01T00:00:00Z'),
        };

        expect(new PersonTypeUtil().mapDto(personType)).toEqual({
            id: personType.id,
            name: 'Jury',
            isBuiltin: false,
            archivedAt: '2026-02-03T04:05:06.000Z',
        });
    });
});
