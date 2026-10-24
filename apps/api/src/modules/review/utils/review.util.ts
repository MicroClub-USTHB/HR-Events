import { Injectable } from '@nestjs/common';
import type { ReviewDto } from '@modules/review/dtos/review.dto';
import type { IReview } from '@modules/review/interfaces/review.interface';

@Injectable()
export class ReviewUtil {
    mapDto(review: IReview): ReviewDto {
        return { id: review.id, name: review.name };
    }
}
