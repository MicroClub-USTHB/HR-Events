import { Injectable } from '@nestjs/common';
import type { SubmissionDetailDto } from '@modules/submission/dtos/submission.detail.dto';
import type { SubmissionDto } from '@modules/submission/dtos/submission.dto';
import type { SubmissionListItemDto } from '@modules/submission/dtos/submission.list-item.dto';
import type { SubmissionPullResponseDto } from '@modules/submission/dtos/submission.pull-response.dto';
import type {
    ISubmission,
    ISubmissionDetailResult,
    ISubmissionListItemResult,
    ISubmissionPullResult,
} from '@modules/submission/interfaces/submission.interface';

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

    mapPullDto(result: ISubmissionPullResult): SubmissionPullResponseDto {
        return {
            formId: result.formId,
            newSubmissions: result.newSubmissions,
            skipped: result.skipped,
            unlinked: result.unlinked,
            lastPulledAt: result.lastPulledAt.toISOString(),
        };
    }

    mapListItemDto(item: ISubmissionListItemResult): SubmissionListItemDto {
        return {
            id: item.id,
            formId: item.formId,
            receivedAt: item.receivedAt.toISOString(),
            isCurrent: item.isCurrent,
            submitterEmail: item.submitterEmail,
            submitterDiscordId: item.submitterDiscordId,
            unlinkedReason: item.unlinkedReason,
            person: item.person,
            eventPerson: item.eventPerson,
            preview: item.preview,
            createdAt: item.createdAt.toISOString(),
            updatedAt: item.updatedAt.toISOString(),
        };
    }

    mapDetailDto(detail: ISubmissionDetailResult): SubmissionDetailDto {
        return {
            id: detail.id,
            formId: detail.formId,
            mcidSubmissionId: detail.mcidSubmissionId,
            clientRef: detail.clientRef,
            receivedAt: detail.receivedAt.toISOString(),
            ingestedAt: detail.ingestedAt.toISOString(),
            submitterEmail: detail.submitterEmail,
            submitterDiscordId: detail.submitterDiscordId,
            eventPersonId: detail.eventPersonId,
            isCurrent: detail.isCurrent,
            unlinkedReason: detail.unlinkedReason,
            person: detail.person,
            eventPerson: detail.eventPerson,
            answers: detail.answers,
            history: detail.history.map(h => ({
                id: h.id,
                receivedAt: h.receivedAt.toISOString(),
                isCurrent: h.isCurrent,
                mcidSubmissionId: h.mcidSubmissionId,
            })),
            createdAt: detail.createdAt.toISOString(),
            updatedAt: detail.updatedAt.toISOString(),
        };
    }
}
