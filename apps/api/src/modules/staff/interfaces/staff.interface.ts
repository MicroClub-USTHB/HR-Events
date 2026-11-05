import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import type { staffTable } from '@modules/staff/tables/staff.table';

export type IStaff = InferSelectModel<typeof staffTable>;

export type IStaffInsertData = InferInsertModel<typeof staffTable>;

export type IStaffUpdateData = Pick<IStaff, 'department'>;
