import { Module } from '@nestjs/common';
import { PersonDomainModule } from '@modules/person/person.domain.module';
import { PersonHttpService } from '@modules/person/services/person.http.service';
import { PersonTypeHttpService } from '@modules/person/services/person.type.http.service';

@Module({
    controllers: [],
    providers: [PersonHttpService, PersonTypeHttpService],
    exports: [PersonHttpService, PersonTypeHttpService],
    imports: [PersonDomainModule],
})
export class PersonHttpModule {}
