import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import type { answerTable } from '@modules/submission/tables/submission.answer.table';
import type { ingestCursorTable } from '@modules/submission/tables/submission.ingest-cursor.table';
import type { submissionTable } from '@modules/submission/tables/submission.table';

export type ISubmission = InferSelectModel<typeof submissionTable>;
export type ISubmissionInsert = InferInsertModel<typeof submissionTable>;

export type IAnswer = InferSelectModel<typeof answerTable>;
export type IAnswerInsert = InferInsertModel<typeof answerTable>;

export type IIngestCursor = InferSelectModel<typeof ingestCursorTable>;
export type IIngestCursorInsert = InferInsertModel<typeof ingestCursorTable>;

export interface ISubmissionWithAnswers extends ISubmission {
    answers: IAnswer[];
}

/**
 * Outcome of one pull or CSV import; the HTTP service turns it into the response DTO.
 */
export interface ISubmissionPullResult {
    formId: string;
    newSubmissions: number;
    skipped: number;
    unlinked: number;
    lastPulledAt: Date;
}

export interface ISubmissionListFilters {
    formId: string;
    isCurrent?: boolean;
    linked?: boolean;
    dateFrom?: Date;
    dateTo?: Date;
    search?: string;
    /** Event persons whose name or email matches `search`. */
    searchEventPersonIds?: string[];
    eventPersonIds?: string[];
}

export interface ISubmissionListItemResult {
    id: string;
    formId: string;
    receivedAt: Date;
    isCurrent: boolean;
    submitterEmail: string | null;
    submitterDiscordId: string | null;
    unlinkedReason: string | null;
    person: {
        id: string;
        name: string;
        email: string;
        discordId: string | null;
    } | null;
    eventPerson: {
        id: string;
        stageName: string | null;
        teamName: string | null;
    } | null;
    preview: Record<string, unknown>;
    createdAt: Date;
    updatedAt: Date;
}

export interface ISubmissionDetailAnswerResult {
    id: string;
    fieldKey: string;
    label: string;
    type: string;
    value: unknown;
}

export interface ISubmissionHistoryItemResult {
    id: string;
    receivedAt: Date;
    isCurrent: boolean;
    mcidSubmissionId: string;
}

export interface ISubmissionDetailResult {
    id: string;
    formId: string;
    mcidSubmissionId: string;
    clientRef: string;
    receivedAt: Date;
    ingestedAt: Date;
    submitterEmail: string | null;
    submitterDiscordId: string | null;
    eventPersonId: string | null;
    isCurrent: boolean;
    unlinkedReason: string | null;
    person: {
        id: string;
        name: string;
        email: string;
        discordId: string | null;
    } | null;
    eventPerson: {
        id: string;
        stageId: string | null;
        stageName: string | null;
        teamId: string | null;
        teamName: string | null;
    } | null;
    answers: ISubmissionDetailAnswerResult[];
    history: ISubmissionHistoryItemResult[];
    createdAt: Date;
    updatedAt: Date;
}
