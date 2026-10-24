import type { PaginationService } from '@common/pagination/services/pagination.service';
import type { EmailDomain } from '@modules/email/domains/email.domain';
import type { IEmail } from '@modules/email/interfaces/email.interface';
import { EmailHttpService } from '@modules/email/services/email.http.service';
import { EmailUtil } from '@modules/email/utils/email.util';

describe('EmailHttpService', () => {
    const emailDomain = { getListOffsetByStaff: vi.fn() };
    const paginationService = {
        offset: vi
            .fn()
            .mockReturnValue({ page: 1, pageSize: 20, limit: 20, offset: 0 }),
    };
    const service = new EmailHttpService(
        emailDomain as unknown as EmailDomain,
        new EmailUtil(),
        paginationService as unknown as PaginationService,
    );

    it('maps the domain page to response DTOs and keeps the page metadata', async () => {
        const email = {
            id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            name: 'Example',
        } as IEmail;
        emailDomain.getListOffsetByStaff.mockResolvedValue({
            data: [email],
            total: 1,
            page: 1,
            pageSize: 20,
        });

        const result = await service.getListOffsetByStaff({
            page: 1,
            pageSize: 20,
        });

        expect(result).toEqual({
            data: [{ id: email.id, name: 'Example' }],
            total: 1,
            page: 1,
            pageSize: 20,
        });
    });
});
