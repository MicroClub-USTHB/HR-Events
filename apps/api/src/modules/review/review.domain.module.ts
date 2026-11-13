import { Module } from '@nestjs/common';
import { CheckinDomainModule } from '@modules/checkin/checkin.domain.module';
import { EventDomainModule } from '@modules/event/event.domain.module';
import { PersonDomainModule } from '@modules/person/person.domain.module';
import { ReviewDomain } from '@modules/review/domains/review.domain';
import { ReviewRepositoryModule } from '@modules/review/review.repository.module';
import { SubmissionDomainModule } from '@modules/submission/submission.domain.module';
import { WorkflowDomainModule } from '@modules/workflow/workflow.domain.module';
import { ReviewUtil } from '@modules/review/utils/review.util';

@Module({
    controllers: [],
    providers: [ReviewDomain, ReviewUtil],
    exports: [ReviewDomain, ReviewUtil],
    imports: [
        ReviewRepositoryModule,
        PersonDomainModule,
        WorkflowDomainModule,
        CheckinDomainModule,
        SubmissionDomainModule,
        EventDomainModule,
    ],
})
export class ReviewDomainModule {}
