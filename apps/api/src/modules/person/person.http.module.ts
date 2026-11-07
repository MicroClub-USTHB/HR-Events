import { Module } from '@nestjs/common';
import { PersonDomainModule } from '@modules/person/person.domain.module';
import { PersonHttpService } from '@modules/person/services/person.http.service';
import { PersonIdentityMismatchHttpService } from '@modules/person/services/person.identity-mismatch.http.service';
import { PersonTypeHttpService } from '@modules/person/services/person.type.http.service';

@Module({
    controllers: [],
    providers: [
        PersonHttpService,
        PersonIdentityMismatchHttpService,
        PersonTypeHttpService,
    ],
    exports: [
        PersonHttpService,
        PersonIdentityMismatchHttpService,
        PersonTypeHttpService,
    ],
    imports: [PersonDomainModule],
})
export class PersonHttpModule {}
