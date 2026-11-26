import { Module } from '@nestjs/common';
import { McidModule } from '@common/mcid/mcid.module';
import { EventDomainModule } from '@modules/event/event.domain.module';
import { TeamDomainModule } from '@modules/team/team.domain.module';
import { PersonDomain } from '@modules/person/domains/person.domain';
import { PersonIdentityMismatchDomain } from '@modules/person/domains/person.identity-mismatch.domain';
import { PersonTypeDomain } from '@modules/person/domains/person.type.domain';
import { PersonRepositoryModule } from '@modules/person/person.repository.module';
import { PersonSearchUtil } from '@modules/person/utils/person.search.util';
import { PersonUtil } from '@modules/person/utils/person.util';
import { PersonTypeUtil } from '@modules/person/utils/person.type.util';

@Module({
    controllers: [],
    providers: [
        PersonDomain,
        PersonIdentityMismatchDomain,
        PersonTypeDomain,
        PersonUtil,
        PersonTypeUtil,
        PersonSearchUtil,
    ],
    exports: [
        PersonDomain,
        PersonIdentityMismatchDomain,
        PersonTypeDomain,
        PersonUtil,
        PersonTypeUtil,
        PersonSearchUtil,
    ],
    imports: [
        PersonRepositoryModule,
        EventDomainModule,
        TeamDomainModule,
        McidModule,
    ],
})
export class PersonDomainModule {}
