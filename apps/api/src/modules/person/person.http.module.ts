import { Module } from '@nestjs/common';
import { PersonDomainModule } from '@modules/person/person.domain.module';
import { PersonHttpService } from '@modules/person/services/person.http.service';

@Module({
    controllers: [],
    providers: [PersonHttpService],
    exports: [PersonHttpService],
    imports: [PersonDomainModule],
})
export class PersonHttpModule {}
