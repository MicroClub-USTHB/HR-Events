import { Module } from '@nestjs/common';
import { AuthHttpModule } from '@modules/auth/auth.http.module';
import { AuthPublicController } from '@modules/auth/controllers/auth.public.controller';
import { FormHttpModule } from '@modules/form/form.http.module';
import { FormPublicController } from '@modules/form/controllers/form.public.controller';
import { SubmissionPublicController } from '@modules/submission/controllers/submission.public.controller';
import { SubmissionHttpModule } from '@modules/submission/submission.http.module';

@Module({
    controllers: [
        AuthPublicController,
        FormPublicController,
        SubmissionPublicController,
    ],
    imports: [AuthHttpModule, FormHttpModule, SubmissionHttpModule],
    providers: [],
    exports: [],
})
export class RouterHttpPublicModule {}
