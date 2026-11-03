import { Module } from '@nestjs/common';
import { PersonDomainModule } from '@modules/person/person.domain.module';
import { PersonTypeHttpService } from '@modules/person/services/person.type.http.service';

@Module({
    controllers: [],
    providers: [PersonTypeHttpService],
    exports: [PersonTypeHttpService],
    imports: [PersonDomainModule],
})
export class PersonHttpModule {}
