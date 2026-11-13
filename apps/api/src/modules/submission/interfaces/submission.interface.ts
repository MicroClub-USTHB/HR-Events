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
