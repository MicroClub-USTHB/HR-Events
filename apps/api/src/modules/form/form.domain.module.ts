import { Module } from '@nestjs/common';
import { FormDomain } from '@modules/form/domains/form.domain';
import { FormRepositoryModule } from '@modules/form/form.repository.module';
import { FormUtil } from '@modules/form/utils/form.util';

@Module({
    controllers: [],
    providers: [FormDomain, FormUtil],
    exports: [FormDomain, FormUtil],
    imports: [FormRepositoryModule],
})
export class FormDomainModule {}
