import { AppUnknownException } from '@app/exceptions/app.unknown.exception';
import { DatabaseUtil } from '@common/database/utils/database.util';
import { DiscordLayoutDomain } from '@modules/discord/domains/discord.layout.domain';
import { DiscordLayoutNameTakenException } from '@modules/discord/exceptions/discord.layout.name-taken.exception';
import { DiscordLayoutNotFoundException } from '@modules/discord/exceptions/discord.layout.not-found.exception';
import type { IDiscordLayout } from '@modules/discord/interfaces/discord.layout.interface';
import type { DiscordLayoutRepository } from '@modules/discord/repositories/discord.layout.repository';

const dto = {
    name: 'Hackathon',
    definition: {
        categories: [
            {
                name: '{event}',

                channels: [{ name: 'general', type: 'text' as const }],
            },
        ],
        roles: [],
    },
};

const layout: IDiscordLayout = {
    id: '93af3f5f-4a01-4f6a-81a5-5df3d31f2347',
    ...dto,
    updatedBy: '123456789012345678',
    createdAt: new Date('2026-10-01T00:00:00Z'),
    updatedAt: new Date('2026-10-01T00:00:00Z'),
};

const uniqueViolation = { code: '23505' };

describe('DiscordLayoutDomain', () => {
    const repository = {
        findWithPaginationOffsetByStaff: vi.fn(),
        findOneById: vi.fn(),
        create: vi.fn(),
        updateById: vi.fn(),
        deleteOneById: vi.fn(),
    };
    const domain = new DiscordLayoutDomain(
        repository as unknown as DiscordLayoutRepository,
        new DatabaseUtil(),
    );

    beforeEach(() => {
        vi.resetAllMocks();
    });

    it('returns the repository page unchanged', async () => {
        const page = { data: [layout], total: 1, page: 1, pageSize: 20 };
        repository.findWithPaginationOffsetByStaff.mockResolvedValue(page);
        const params = { page: 1, pageSize: 20, limit: 20, offset: 0 };

        await expect(domain.getListOffsetByStaff(params)).resolves.toBe(page);
        expect(repository.findWithPaginationOffsetByStaff).toHaveBeenCalledWith(
            params,
        );
    });

    it('returns one layout', async () => {
        repository.findOneById.mockResolvedValue(layout);

        await expect(domain.getOneById(layout.id)).resolves.toBe(layout);
    });

    it('rejects an unknown layout', async () => {
        repository.findOneById.mockResolvedValue(null);

        await expect(domain.getOneById(layout.id)).rejects.toBeInstanceOf(
            DiscordLayoutNotFoundException,
        );
    });

    it('creates a layout stamped with the author', async () => {
        repository.create.mockResolvedValue(layout);

        await expect(domain.create(dto, '123456789012345678')).resolves.toBe(
            layout,
        );
        expect(repository.create).toHaveBeenCalledWith({
            ...dto,
            updatedBy: '123456789012345678',
        });
    });

    it('rejects a layout name that is already used', async () => {
        repository.create.mockRejectedValue(uniqueViolation);

        await expect(
            domain.create(dto, '123456789012345678'),
        ).rejects.toBeInstanceOf(DiscordLayoutNameTakenException);
    });

    it('wraps any other write failure', async () => {
        repository.create.mockRejectedValue(new Error('boom'));

        await expect(
            domain.create(dto, '123456789012345678'),
        ).rejects.toBeInstanceOf(AppUnknownException);
    });

    it('updates a layout stamped with the editor', async () => {
        repository.updateById.mockResolvedValue(layout);

        await expect(
            domain.update(layout.id, dto, '999999999999999999'),
        ).resolves.toBe(layout);
        expect(repository.updateById).toHaveBeenCalledWith(layout.id, {
            ...dto,
            updatedBy: '999999999999999999',
        });
    });

    it('rejects updating an unknown layout', async () => {
        repository.updateById.mockResolvedValue(null);

        await expect(
            domain.update(layout.id, dto, '999999999999999999'),
        ).rejects.toBeInstanceOf(DiscordLayoutNotFoundException);
    });

    it('rejects renaming a layout to a name already used', async () => {
        repository.updateById.mockRejectedValue(uniqueViolation);

        await expect(
            domain.update(layout.id, dto, '999999999999999999'),
        ).rejects.toBeInstanceOf(DiscordLayoutNameTakenException);
    });

    it('deletes a layout and returns it', async () => {
        repository.deleteOneById.mockResolvedValue(layout);

        await expect(domain.deleteOneById(layout.id)).resolves.toBe(layout);
    });

    it('rejects deleting an unknown layout', async () => {
        repository.deleteOneById.mockResolvedValue(null);

        await expect(domain.deleteOneById(layout.id)).rejects.toBeInstanceOf(
            DiscordLayoutNotFoundException,
        );
    });
});
