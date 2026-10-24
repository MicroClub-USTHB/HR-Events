import { EmailDomain } from '@modules/email/domains/email.domain';
import { EmailNotFoundException } from '@modules/email/exceptions/email.not-found.exception';
import type { IEmail } from '@modules/email/interfaces/email.interface';
import type { EmailRepository } from '@modules/email/repositories/email.repository';

const email: IEmail = {
    id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
    name: 'Example',
    createdAt: new Date('2026-10-01T00:00:00Z'),
    updatedAt: new Date('2026-10-01T00:00:00Z'),
};

describe('EmailDomain', () => {
    const emailRepository = {
        findWithPaginationOffsetByStaff: vi.fn(),
        findOneById: vi.fn(),
        create: vi.fn(),
    };
    const domain = new EmailDomain(
        emailRepository as unknown as EmailRepository,
    );

    beforeEach(() => {
        vi.resetAllMocks();
    });

    it('returns the email when it exists', async () => {
        emailRepository.findOneById.mockResolvedValue(email);

        await expect(domain.getOneById(email.id)).resolves.toBe(email);
    });

    it('throws EmailNotFoundException when the email is missing', async () => {
        emailRepository.findOneById.mockResolvedValue(null);

        await expect(domain.getOneById(email.id)).rejects.toBeInstanceOf(
            EmailNotFoundException,
        );
    });

    it('creates through the repository', async () => {
        emailRepository.create.mockResolvedValue(email);

        await expect(domain.create({ name: 'Example' })).resolves.toBe(email);
    });
});
