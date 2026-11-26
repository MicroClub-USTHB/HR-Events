import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import type { IFormField } from '@modules/form/interfaces/form.field.interface';
import type { formTable } from '@modules/form/tables/form.table';

export type IForm = InferSelectModel<typeof formTable>;
export type IFormInsert = InferInsertModel<typeof formTable>;

export interface IFormWithFields extends IForm {
    fields: IFormField[];
}
