import type { InferSelectModel } from 'drizzle-orm';
import type { teamTable } from '@modules/team/tables/team.table';

export type ITeam = InferSelectModel<typeof teamTable>;
