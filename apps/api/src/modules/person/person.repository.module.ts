import { Module } from '@nestjs/common';
import { EventPersonRepository } from '@modules/person/repositories/person.event-person.repository';
import { PersonIdentityMismatchRepository } from '@modules/person/repositories/person.identity-mismatch.repository';
import { PersonRepository } from '@modules/person/repositories/person.repository';
import { PersonTypeRepository } from '@modules/person/repositories/person.type.repository';
import { PersonSearchUtil } from '@modules/person/utils/person.search.util';

@Module({
    controllers: [],
    providers: [
        PersonTypeRepository,
        PersonRepository,
        EventPersonRepository,
        PersonIdentityMismatchRepository,
        PersonSearchUtil,
    ],
    exports: [
        PersonTypeRepository,
        PersonRepository,
        EventPersonRepository,
        PersonIdentityMismatchRepository,
    ],
    imports: [],
})
export class PersonRepositoryModule {}
