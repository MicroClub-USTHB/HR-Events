import type { IEventPersonDetail } from '@modules/person/interfaces/person.event-person.interface';
import type { IPerson } from '@modules/person/interfaces/person.interface';
import { PersonUtil } from '@modules/person/utils/person.util';

const eventId = 'd3f4b1c5-4e88-4a12-8a58-8e2e04e78a51';
const eventPersonId = 'b7c1d8e9-2a3b-4c5d-8e9f-0a1b2c3d4e5f';
const personId = '55e03c03-3f33-4f6b-9a4e-1b2c3d4e5f60';
const typeId = '9a41c1b0-1c9a-4b0d-8d0e-6f2a3b4c5d6e';

function buildPerson(overrides: Partial<IPerson> = {}): IPerson {
    return {
        id: personId,
        name: 'Aya Benali',
        email: 'aya@club.dz',
        discordId: null,
        organization: null,
        phone: null,
        createdAt: new Date('2026-10-01T00:00:00.000Z'),
        updatedAt: new Date('2026-10-01T00:00:00.000Z'),
        ...overrides,
    };
}

function buildDetail(
    overrides: Partial<IEventPersonDetail> = {},
): IEventPersonDetail {
    return {
        id: eventPersonId,
        eventId,
        personId,
        typeId,
        workflowId: '2b3c4d5e-6f70-4b8c-9d0e-1f2a3b4c5d6e',
        stageId: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
        teamId: null,
        teamTypedName: null,
        sourceSubmissionId: null,
        addedBy: null,
        name: 'Aya Benali',
        email: 'aya@club.dz',
        discordId: null,
        organization: null,
        phone: null,
        hasUnresolvedMismatch: false,
        createdAt: new Date('2026-10-01T00:00:00.000Z'),
        updatedAt: new Date('2026-10-01T00:00:00.000Z'),
        ...overrides,
    };
}

describe('PersonUtil', () => {
    const util = new PersonUtil();

    it('maps a person row to its wire DTO', () => {
        expect(
            util.mapPerson(
                buildPerson({
                    discordId: '123456789012345678',
                    organization: 'Nexa',
                    phone: '0555',
                }),
            ),
        ).toEqual({
            id: personId,
            name: 'Aya Benali',
            email: 'aya@club.dz',
            discordId: '123456789012345678',
            organization: 'Nexa',
            phone: '0555',
        });
    });

    it('keeps nullables as null', () => {
        const person = util.mapPerson(buildPerson());

        expect(person.discordId).toBeNull();
        expect(person.organization).toBeNull();
        expect(person.phone).toBeNull();
    });

    it('maps an event person row to its wire DTO with the row id as eventPersonId', () => {
        const detail = buildDetail({
            teamId: '3c4d5e6f-7081-4c9d-0e1f-2a3b4c5d6e70',
            teamTypedName: null,
            addedBy: 'hr',
        });

        expect(util.mapEventPerson(detail)).toEqual({
            eventPersonId: eventPersonId,
            personId,
            eventId,
            typeId,
            workflowId: '2b3c4d5e-6f70-4b8c-9d0e-1f2a3b4c5d6e',
            stageId: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
            teamId: '3c4d5e6f-7081-4c9d-0e1f-2a3b4c5d6e70',
            teamTypedName: null,
            sourceSubmissionId: null,
            addedBy: 'hr',
            name: 'Aya Benali',
            email: 'aya@club.dz',
            discordId: null,
            organization: null,
            phone: null,
            hasUnresolvedMismatch: false,
        });
    });
});
