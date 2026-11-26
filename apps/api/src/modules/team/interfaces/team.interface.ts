import type { InferSelectModel, InferInsertModel } from 'drizzle-orm';
import type { teamTable } from '@modules/team/tables/team.table';

export type ITeam = InferSelectModel<typeof teamTable>;

export type ITeamInsertData = InferInsertModel<typeof teamTable>;

export type ITeamUpdateData = Partial<Pick<ITeam, 'name' | 'description'>>;
