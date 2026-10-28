import type { DatabaseService } from '@common/database/services/database.service';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { IDiscordLayoutWriteData } from '@modules/discord/interfaces/discord.layout.interface';
import { DiscordLayoutRepository } from '@modules/discord/repositories/discord.layout.repository';
import type { ITestDatabaseService } from '@testint/support/isolation';
import { withIsolatedDatabase } from '@testint/support/isolation';

function buildRepository(
    database: ITestDatabaseService,
): DiscordLayoutRepository {
    return new DiscordLayoutRepository(
        database as DatabaseService,
        new PaginationService(),
    );
}

function layout(name: string): IDiscordLayoutWriteData {
    return {
        name,
        updatedBy: '123456789012345678',
        definition: {
            categories: [

                {

                    name: '{event}',

                    channels: [{ name: 'general', type: 'text' }],

                },

            ],
            roles: [{ name: '{event} staff', color: 0xff0000 }],
        },
    };
}

function pgErrorCodeOf(error: unknown): string | undefined {
    const cause = (error as { cause?: { code?: string } }).cause;

    return cause?.code;
}

describe('DiscordLayoutRepository', () => {
    it('stores a layout with its definition', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);

            const created = await repository.create(layout('Hackathon'));
            const found = await repository.findOneById(created.id);

            expect(found).toMatchObject(layout('Hackathon'));
            expect(found?.updatedAt).toBeInstanceOf(Date);
        });
    });

    it('rejects a second layout with the same name', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            await repository.create(layout('Hackathon'));

            const error = await repository
                .create(layout('Hackathon'))
                .catch(reason => reason);

            expect(pgErrorCodeOf(error)).toBe('23505');
        });
    });

    it('lists layouts by name with paging totals', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            await repository.create(layout('Workshop'));
            await repository.create(layout('Hackathon'));
            await repository.create(layout('Talk'));

            const page = await repository.findWithPaginationOffsetByStaff({
                page: 1,
                pageSize: 2,
                limit: 2,
                offset: 0,
            });

            expect(page.data.map(item => item.name)).toEqual([
                'Hackathon',
                'Talk',
            ]);
            expect(page.total).toBe(3);
        });
    });

    it('replaces name and definition on update', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const created = await repository.create(layout('Hackathon'));
            const next = {
                ...layout('Hack 2'),
                updatedBy: '999999999999999999',
            };

            const updated = await repository.updateById(created.id, next);

            expect(updated).toMatchObject(next);
        });
    });

    it('answers null for an unknown layout', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const id = '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11';

            expect(await repository.findOneById(id)).toBeNull();
            expect(
                await repository.updateById(id, layout('Hackathon')),
            ).toBeNull();
            expect(await repository.deleteOneById(id)).toBeNull();
        });
    });

    it('deletes a layout', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const created = await repository.create(layout('Hackathon'));

            const deleted = await repository.deleteOneById(created.id);

            expect(deleted?.id).toBe(created.id);
            expect(await repository.findOneById(created.id)).toBeNull();
        });
    });
});
