import { Module } from '@nestjs/common';
import { FormRepository } from '@modules/form/repositories/form.repository';

@Module({
    controllers: [],
    providers: [FormRepository],
    exports: [FormRepository],
    imports: [],
})
export class FormRepositoryModule {}
