import { Module } from '@nestjs/common';
import { StaffStaffController } from '@modules/staff/controllers/staff.staff.controller';
import { StaffHttpModule } from '@modules/staff/staff.http.module';
import { AuthStaffController } from '@modules/auth/controllers/auth.staff.controller';
import { AuthHttpModule } from '@modules/auth/auth.http.module';
import {
    DiscordLayoutStaffController,
    DiscordStaffController,
} from '@modules/discord/controllers/discord.staff.controller';
import { DiscordHttpModule } from '@modules/discord/discord.http.module';
import {
    EmailStaffController,
    EmailSendStaffController,
} from '@modules/email/controllers/email.staff.controller';
import { EmailHttpModule } from '@modules/email/email.http.module';
import { ReviewStaffController } from '@modules/review/controllers/review.staff.controller';
import { ReviewHttpModule } from '@modules/review/review.http.module';
import { CheckinStaffController } from '@modules/checkin/controllers/checkin.staff.controller';
import { CheckinHttpModule } from '@modules/checkin/checkin.http.module';
import { SubmissionStaffController } from '@modules/submission/controllers/submission.staff.controller';
import { SubmissionHttpModule } from '@modules/submission/submission.http.module';
import { FormStaffController } from '@modules/form/controllers/form.staff.controller';
import { FormHttpModule } from '@modules/form/form.http.module';
import { WorkflowStaffController } from '@modules/workflow/controllers/workflow.staff.controller';
import { WorkflowHttpModule } from '@modules/workflow/workflow.http.module';
import {
    PersonStaffController,
    PersonTypeStaffController,
} from '@modules/person/controllers/person.staff.controller';
import { PersonHttpModule } from '@modules/person/person.http.module';
import { TeamStaffController } from '@modules/team/controllers/team.staff.controller';
import { TeamHttpModule } from '@modules/team/team.http.module';
import {
    EventPhaseStaffController,
    EventStaffController,
} from '@modules/event/controllers/event.staff.controller';
import { EventHttpModule } from '@modules/event/event.http.module';

@Module({
    controllers: [
        AuthStaffController,
        EventStaffController,
        EventPhaseStaffController,
        TeamStaffController,
        PersonStaffController,
        PersonTypeStaffController,
        WorkflowStaffController,
        FormStaffController,
        SubmissionStaffController,
        CheckinStaffController,
        ReviewStaffController,
        EmailStaffController,
        EmailSendStaffController,
        DiscordStaffController,
        DiscordLayoutStaffController,
        StaffStaffController,
    ],
    imports: [
        AuthHttpModule,
        EventHttpModule,
        TeamHttpModule,
        PersonHttpModule,
        WorkflowHttpModule,
        FormHttpModule,
        SubmissionHttpModule,
        CheckinHttpModule,
        ReviewHttpModule,
        EmailHttpModule,
        DiscordHttpModule,
        StaffHttpModule,
    ],
    providers: [],
    exports: [],
})
export class RouterHttpStaffModule {}
