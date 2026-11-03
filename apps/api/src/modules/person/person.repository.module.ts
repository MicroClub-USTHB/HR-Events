import { Module } from '@nestjs/common';
import { PersonTypeRepository } from '@modules/person/repositories/person.type.repository';

@Module({
    controllers: [],
    providers: [PersonTypeRepository],
    exports: [PersonTypeRepository],
    imports: [],
})
export class PersonRepositoryModule {}
