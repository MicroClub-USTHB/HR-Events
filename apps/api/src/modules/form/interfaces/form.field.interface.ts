import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import type { formFieldTable } from '@modules/form/tables/form.field.table';

export type IFormField = InferSelectModel<typeof formFieldTable>;
export type IFormFieldInsert = InferInsertModel<typeof formFieldTable>;
