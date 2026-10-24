import { Module } from '@nestjs/common';
import { PersonDomain } from '@modules/person/domains/person.domain';
import { PersonRepositoryModule } from '@modules/person/person.repository.module';
import { PersonUtil } from '@modules/person/utils/person.util';

@Module({
    controllers: [],
    providers: [PersonDomain, PersonUtil],
    exports: [PersonDomain, PersonUtil],
    imports: [PersonRepositoryModule],
})
export class PersonDomainModule {}
