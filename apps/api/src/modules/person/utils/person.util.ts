import { Injectable } from '@nestjs/common';
import type { PersonDto } from '@modules/person/dtos/person.dto';
import type { EventPersonDto } from '@modules/person/dtos/person.event-person.dto';
import type { IEventPersonDetail } from '@modules/person/interfaces/person.event-person.interface';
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
            sourceSubmissionId: eventPerson.sourceSubmissionId,
            addedBy: eventPerson.addedBy,
            name: eventPerson.name,
            email: eventPerson.email,
            discordId: eventPerson.discordId,
            organization: eventPerson.organization,
            phone: eventPerson.phone,
        };
    }
}
