import type { InferSelectModel } from 'drizzle-orm';
import type { formTable } from '@modules/form/tables/form.table';

export type IForm = InferSelectModel<typeof formTable>;
