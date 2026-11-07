import { Module } from '@nestjs/common';
import { EventPersonRepository } from '@modules/person/repositories/person.event-person.repository';
import { PersonRepository } from '@modules/person/repositories/person.repository';
import { PersonTypeRepository } from '@modules/person/repositories/person.type.repository';
import { PersonSearchUtil } from '@modules/person/utils/person.search.util';

@Module({
    controllers: [],
    providers: [
        PersonTypeRepository,
        PersonRepository,
        EventPersonRepository,
        PersonSearchUtil,
    ],
    exports: [PersonTypeRepository, PersonRepository, EventPersonRepository],
    imports: [],
})
export class PersonRepositoryModule {}
