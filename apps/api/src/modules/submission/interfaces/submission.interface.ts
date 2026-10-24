import type { InferSelectModel } from 'drizzle-orm';
import type { submissionTable } from '@modules/submission/tables/submission.table';

export type ISubmission = InferSelectModel<typeof submissionTable>;
