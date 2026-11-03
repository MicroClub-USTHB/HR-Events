import { Module } from '@nestjs/common';
import { PersonTypeDomain } from '@modules/person/domains/person.type.domain';
import { PersonRepositoryModule } from '@modules/person/person.repository.module';
import { PersonTypeUtil } from '@modules/person/utils/person.type.util';

@Module({
    controllers: [],
    providers: [PersonTypeDomain, PersonTypeUtil],
    exports: [PersonTypeDomain, PersonTypeUtil],
    imports: [PersonRepositoryModule],
})
export class PersonDomainModule {}
