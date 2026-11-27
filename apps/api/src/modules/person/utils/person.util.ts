import { Injectable } from '@nestjs/common';
import type { PersonDto } from '@modules/person/dtos/person.dto';
import type { EventPersonDto } from '@modules/person/dtos/person.event-person.dto';
import type { IEventPersonDetail } from '@modules/person/interfaces/person.event-person.interface';
import type {
    PersonIdentityMismatchDto,
    PersonIdentityMismatchResolvedDto,
} from '@modules/person/dtos/person.identity-mismatch.dto';
import type {
    IPersonIdentityMismatch,
    IPersonIdentityMismatchDetail,
} from '@modules/person/interfaces/person.identity-mismatch.interface';
import type { IPerson } from '@modules/person/interfaces/person.interface';

@Injectable()
export class PersonUtil {
    mapPerson(person: IPerson): PersonDto {
        return {
            id: person.id,
            name: person.name,
            email: person.email,
            discordId: person.discordId,
            organization: person.organization,
            phone: person.phone,
        };
    }

    mapEventPerson(eventPerson: IEventPersonDetail): EventPersonDto {
        return {
            eventPersonId: eventPerson.id,
            personId: eventPerson.personId,
            eventId: eventPerson.eventId,
            typeId: eventPerson.typeId,
            workflowId: eventPerson.workflowId,
            stageId: eventPerson.stageId,
            teamId: eventPerson.teamId,
            teamTypedName: eventPerson.teamTypedName,
            sourceSubmissionId: eventPerson.sourceSubmissionId,
            addedBy: eventPerson.addedBy,
            name: eventPerson.name,
            email: eventPerson.email,
            discordId: eventPerson.discordId,
            organization: eventPerson.organization,
            phone: eventPerson.phone,
            hasUnresolvedMismatch: eventPerson.hasUnresolvedMismatch,
        };
    }

    mapMismatch(
        mismatch: IPersonIdentityMismatchDetail,
    ): PersonIdentityMismatchDto {
        return {
            id: mismatch.id,
            eventId: mismatch.eventId,
            source: mismatch.source as PersonIdentityMismatchDto['source'],
            firstSeenAt: mismatch.firstSeenAt.toISOString(),
            lastSeenAt: mismatch.lastSeenAt.toISOString(),
            resolvedAt: mismatch.resolvedAt?.toISOString() ?? null,
            resolvedBy: mismatch.resolvedBy,
            dismissed: mismatch.dismissed,
            keptPerson: mismatch.keptPerson,
            otherPerson: mismatch.otherPerson,
        };
    }

    // Only called on a row that was just resolved, so resolvedAt and resolvedBy are set.
    mapResolvedMismatch(
        mismatch: IPersonIdentityMismatch,
    ): PersonIdentityMismatchResolvedDto {
        return {
            id: mismatch.id,
            keptPersonId: mismatch.keptPersonId,
            otherPersonId: mismatch.otherPersonId,
            eventId: mismatch.eventId,
            resolvedAt: (mismatch.resolvedAt as Date).toISOString(),
            resolvedBy: mismatch.resolvedBy as string,
            dismissed: mismatch.dismissed,
        };
    }
}
