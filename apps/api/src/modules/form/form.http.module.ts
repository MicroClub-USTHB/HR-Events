import { Module } from '@nestjs/common';
import { FormDomainModule } from '@modules/form/form.domain.module';
import { FormHttpService } from '@modules/form/services/form.http.service';

@Module({
    controllers: [],
    providers: [FormHttpService],
    exports: [FormHttpService],
    imports: [FormDomainModule],
})
export class FormHttpModule {}
