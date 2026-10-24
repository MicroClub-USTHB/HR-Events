import { Module } from '@nestjs/common';
import { ReviewRepository } from '@modules/review/repositories/review.repository';

@Module({
    controllers: [],
    providers: [ReviewRepository],
    exports: [ReviewRepository],
    imports: [],
})
export class ReviewRepositoryModule {}
