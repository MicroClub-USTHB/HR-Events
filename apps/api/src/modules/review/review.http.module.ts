import { Module } from '@nestjs/common';
import { ReviewDomainModule } from '@modules/review/review.domain.module';
import { ReviewHttpService } from '@modules/review/services/review.http.service';

@Module({
    controllers: [],
    providers: [ReviewHttpService],
    exports: [ReviewHttpService],
    imports: [ReviewDomainModule],
})
export class ReviewHttpModule {}
