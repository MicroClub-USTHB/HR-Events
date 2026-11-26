import type {
    IPerson,
    IPersonInsertData,
    IPersonUpdateData,
} from '@modules/person/interfaces/person.interface';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';

export interface IPersonRepository {
    findOneById(id: string): Promise<IPerson | null>;
    findOneByEmail(email: string): Promise<IPerson | null>;
    findOneByDiscordId(discordId: string): Promise<IPerson | null>;
    create(data: IPersonInsertData): Promise<IPerson>;
    createInTx(
        tx: IDatabaseTransactionClient,
        data: IPersonInsertData,
    ): Promise<IPerson>;
    updateById(id: string, data: IPersonUpdateData): Promise<IPerson | null>;
}
