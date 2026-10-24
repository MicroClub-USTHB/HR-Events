import type { InferSelectModel } from 'drizzle-orm';
import type { emailTable } from '@modules/email/tables/email.table';

export type IEmail = InferSelectModel<typeof emailTable>;
