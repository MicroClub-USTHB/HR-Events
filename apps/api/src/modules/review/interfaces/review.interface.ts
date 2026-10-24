import type { InferSelectModel } from 'drizzle-orm';
import type { reviewTable } from '@modules/review/tables/review.table';

export type IReview = InferSelectModel<typeof reviewTable>;
