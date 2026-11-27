import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import type { eventPersonTable } from '@modules/person/tables/person.event-person.table';
import type { PersonMismatchSourceValue } from '@modules/person/constants/person.constant';
import type { IPerson } from '@modules/person/interfaces/person.interface';

export type IEventPerson = InferSelectModel<typeof eventPersonTable>;

export type IEventPersonInsertData = InferInsertModel<typeof eventPersonTable>;

export type IEventPersonUpdateData = Partial<
    Pick<IEventPerson, 'stageId' | 'teamId' | 'teamTypedName'>
>;

export interface IEventPeopleSummary {
    total: number;
    byType: { typeId: string; count: number }[];
    byStage: { workflowId: string; stageId: string; count: number }[];
    unresolvedMismatches: number;
}

export interface IEventPersonListOptions {
    eventId: string;
    workflowId?: string;
    stageId?: string;
    teamId?: string;
    personTypeId?: string;
    search?: string;
}

export interface ICreateEventPersonInput {
    eventId: string;
    personId: string;
    typeId: string;
    workflowId: string;
    stageId: string;
    teamId?: string;
    sourceSubmissionId?: string;
    addedBy?: string;
}

export interface IMatchOrCreatePersonInput {
    name: string;
    email: string;
    discordId: string | null;
    organization: string | null;
    // Context of the match, recorded with an identity mismatch when there is one.
    eventId?: string;
    source?: PersonMismatchSourceValue;
}

export interface IEventPersonSubmitter {
    discordId: string | null;
    email: string | null;
}

export type IEventPersonDetail = IEventPerson &
    Pick<IPerson, 'name' | 'email' | 'discordId' | 'organization' | 'phone'> & {
        hasUnresolvedMismatch: boolean;
    };
