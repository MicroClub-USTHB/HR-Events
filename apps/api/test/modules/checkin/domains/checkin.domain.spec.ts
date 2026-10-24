import { CheckinDomain } from '@modules/checkin/domains/checkin.domain';
import { CheckinNotFoundException } from '@modules/checkin/exceptions/checkin.not-found.exception';
import type { ICheckin } from '@modules/checkin/interfaces/checkin.interface';
import type { CheckinRepository } from '@modules/checkin/repositories/checkin.repository';

const checkin: ICheckin = {
    id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
    name: 'Example',
    createdAt: new Date('2026-10-01T00:00:00Z'),
    updatedAt: new Date('2026-10-01T00:00:00Z'),
};

describe('CheckinDomain', () => {
    const checkinRepository = {
        findWithPaginationOffsetByStaff: vi.fn(),
        findOneById: vi.fn(),
        create: vi.fn(),
    };
    const domain = new CheckinDomain(
        checkinRepository as unknown as CheckinRepository,
    );

    beforeEach(() => {
        vi.resetAllMocks();
    });

    it('returns the checkin when it exists', async () => {
        checkinRepository.findOneById.mockResolvedValue(checkin);

        await expect(domain.getOneById(checkin.id)).resolves.toBe(checkin);
    });

    it('throws CheckinNotFoundException when the checkin is missing', async () => {
        checkinRepository.findOneById.mockResolvedValue(null);

        await expect(domain.getOneById(checkin.id)).rejects.toBeInstanceOf(
            CheckinNotFoundException,
        );
    });

    it('creates through the repository', async () => {
        checkinRepository.create.mockResolvedValue(checkin);

        await expect(domain.create({ name: 'Example' })).resolves.toBe(checkin);
    });
});
