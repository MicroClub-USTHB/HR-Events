import type { IPerson } from '@modules/person/interfaces/person.interface';
import { PersonUtil } from '@modules/person/utils/person.util';

describe('PersonUtil', () => {
    it('maps a row to its wire DTO', () => {
        const person = {
            id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            name: 'Example',
        } as IPerson;

        expect(new PersonUtil().mapDto(person)).toEqual({
            id: person.id,
            name: 'Example',
        });
    });
});
