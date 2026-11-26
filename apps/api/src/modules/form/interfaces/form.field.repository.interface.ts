import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type {
    IFormField,
    IFormFieldInsert,
} from '@modules/form/interfaces/form.field.interface';

export interface IFormFieldRepository {
    findAllByFormId(formId: string): Promise<IFormField[]>;
    findOneById(id: string): Promise<IFormField | null>;
    findOneByFormIdAndKey(
        formId: string,
        key: string,
    ): Promise<IFormField | null>;
    countByFormId(formId: string): Promise<number>;
    create(data: IFormFieldInsert): Promise<IFormField>;
    createInTx(
        tx: IDatabaseTransactionClient,
        data: IFormFieldInsert,
    ): Promise<IFormField>;
    updateById(
        id: string,
        data: Partial<IFormFieldInsert>,
    ): Promise<IFormField | null>;
    updateByIdInTx(
        tx: IDatabaseTransactionClient,
        id: string,
        data: Partial<IFormFieldInsert>,
    ): Promise<IFormField | null>;
    deleteById(id: string): Promise<boolean>;
    deleteByIdInTx(
        tx: IDatabaseTransactionClient,
        id: string,
    ): Promise<boolean>;
    reorderInTx(
        tx: IDatabaseTransactionClient,
        updates: { id: string; position: number }[],
    ): Promise<void>;
}
