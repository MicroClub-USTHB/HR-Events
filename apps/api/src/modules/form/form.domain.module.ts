import { Module } from '@nestjs/common';
import { McidModule } from '@common/mcid/mcid.module';
import { SecretModule } from '@common/secret/secret.module';
import { EventDomainModule } from '@modules/event/event.domain.module';
import { FormDomain } from '@modules/form/domains/form.domain';
import { FormRepositoryModule } from '@modules/form/form.repository.module';
import { FormMcidSchemaUtil } from '@modules/form/utils/form.mcid-schema.util';
import { FormUtil } from '@modules/form/utils/form.util';
import { TeamDomainModule } from '@modules/team/team.domain.module';
import { WorkflowDomainModule } from '@modules/workflow/workflow.domain.module';

@Module({
    controllers: [],
    providers: [FormDomain, FormUtil, FormMcidSchemaUtil],
    exports: [FormDomain, FormUtil, FormMcidSchemaUtil],
    imports: [
        FormRepositoryModule,
        EventDomainModule,
        WorkflowDomainModule,
        TeamDomainModule,
        McidModule,
        SecretModule,
    ],
})
export class FormDomainModule {}
