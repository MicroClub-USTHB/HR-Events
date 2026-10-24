import { Injectable } from '@nestjs/common';
import type { SubmissionDto } from '@modules/submission/dtos/submission.dto';
import type { ISubmission } from '@modules/submission/interfaces/submission.interface';

@Injectable()
export class SubmissionUtil {
    mapDto(submission: ISubmission): SubmissionDto {
        return { id: submission.id, name: submission.name };
    }
}
