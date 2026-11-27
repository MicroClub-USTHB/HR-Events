import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import type { teamCommentTable } from '@modules/team/tables/team.comment.table';

export type ITeamComment = InferSelectModel<typeof teamCommentTable>;

export type ITeamCommentInsertData = InferInsertModel<typeof teamCommentTable>;
