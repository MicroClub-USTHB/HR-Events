import type { InferSelectModel } from 'drizzle-orm';
import type { checkinTable } from '@modules/checkin/tables/checkin.table';

export type ICheckin = InferSelectModel<typeof checkinTable>;
