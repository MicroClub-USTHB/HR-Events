import { Module } from '@nestjs/common';
import { FormFieldRepository } from '@modules/form/repositories/form.field.repository';
import { FormRepository } from '@modules/form/repositories/form.repository';

@Module({
    controllers: [],
    providers: [FormRepository, FormFieldRepository],
    exports: [FormRepository, FormFieldRepository],
    imports: [],
})
export class FormRepositoryModule {}
