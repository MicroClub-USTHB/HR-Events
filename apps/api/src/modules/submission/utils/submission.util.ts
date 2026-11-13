import { Injectable } from '@nestjs/common';
import type { SubmissionDto } from '@modules/submission/dtos/submission.dto';
import type { ISubmission } from '@modules/submission/interfaces/submission.interface';

@Injectable()
export class SubmissionUtil {
    mapDto(submission: ISubmission): SubmissionDto {
        return {
            id: submission.id,
            formId: submission.formId,
            mcidSubmissionId: submission.mcidSubmissionId,
            clientRef: submission.clientRef,
            receivedAt: submission.receivedAt.toISOString(),
            ingestedAt: submission.ingestedAt.toISOString(),
            submitterEmail: submission.submitterEmail,
            submitterDiscordId: submission.submitterDiscordId,
            eventPersonId: submission.eventPersonId,
            isCurrent: submission.isCurrent,
            unlinkedReason: submission.unlinkedReason,
            createdAt: submission.createdAt.toISOString(),
            updatedAt: submission.updatedAt.toISOString(),
        };
    }
}
