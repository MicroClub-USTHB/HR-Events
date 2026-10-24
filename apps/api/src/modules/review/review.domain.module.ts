import { Module } from '@nestjs/common';
import { ReviewDomain } from '@modules/review/domains/review.domain';
import { ReviewRepositoryModule } from '@modules/review/review.repository.module';
import { ReviewUtil } from '@modules/review/utils/review.util';

@Module({
    controllers: [],
    providers: [ReviewDomain, ReviewUtil],
    exports: [ReviewDomain, ReviewUtil],
    imports: [ReviewRepositoryModule],
})
export class ReviewDomainModule {}
