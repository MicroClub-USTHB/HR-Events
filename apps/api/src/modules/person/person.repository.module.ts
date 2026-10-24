import { Module } from '@nestjs/common';
import { PersonRepository } from '@modules/person/repositories/person.repository';

@Module({
    controllers: [],
    providers: [PersonRepository],
    exports: [PersonRepository],
    imports: [],
})
export class PersonRepositoryModule {}
