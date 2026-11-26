import type { InferSelectModel } from 'drizzle-orm';
import type { personIdentityMismatchTable } from '@modules/person/tables/person.identity-mismatch.table';
import type { PersonMismatchSourceValue } from '@modules/person/constants/person.constant';
import type { IPerson } from '@modules/person/interfaces/person.interface';

export type IPersonIdentityMismatch = InferSelectModel<
    typeof personIdentityMismatchTable
>;

export interface IRecordMismatchInput {
    keptPersonId: string;
    otherPersonId: string;
    eventId: string | null;
    source: PersonMismatchSourceValue | null;
}

export interface IMismatchListOptions {
    eventId: string;
    resolved: boolean;
}

export type IMismatchPerson = Pick<
    IPerson,
    'name' | 'email' | 'discordId' | 'organization'
> & { personId: string; eventPersonId: string | null };

export interface IPersonIdentityMismatchDetail extends IPersonIdentityMismatch {
    keptPerson: IMismatchPerson;
    otherPerson: IMismatchPerson;
}
