import type { EmailTemplateDomain } from '@modules/email/domains/email.template.domain';
import type { IEmailTemplate } from '@modules/email/interfaces/email.template.interface';
import { EmailTemplateHttpService } from '@modules/email/services/email.template.http.service';
import { EmailTemplateUtil } from '@modules/email/utils/email.template.util';

const template: IEmailTemplate = {
    id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
    eventId: null,
    personTypeId: null,
    kind: 'rejected',
    subject: 's',
    body: 'b',
    updatedBy: '1',
    createdAt: new Date(),
    updatedAt: new Date(),
};
const wire = {
    id: template.id,
    eventId: null,
    personTypeId: null,
    kind: 'rejected',
    subject: 's',
    body: 'b',
    updatedBy: '1',
};

describe('EmailTemplateHttpService', () => {
    const domain = {
        getListByStaff: vi.fn(),
        getOneById: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        preview: vi.fn(),
    };
    const service = new EmailTemplateHttpService(
        domain as unknown as EmailTemplateDomain,
        new EmailTemplateUtil(),
    );

    beforeEach(() => {
        vi.resetAllMocks();
    });

    it('lists as DTOs, with no event meaning only the defaults', async () => {
        domain.getListByStaff.mockResolvedValue([template]);

        await expect(service.getListByStaff({})).resolves.toEqual({
            data: [wire],
        });
        expect(domain.getListByStaff).toHaveBeenCalledWith(null);
    });

    it('gets one as a DTO', async () => {
        domain.getOneById.mockResolvedValue(template);

        await expect(service.getOneById({ id: template.id })).resolves.toEqual({
            data: wire,
        });
    });

    it('passes the author on create and update', async () => {
        domain.create.mockResolvedValue(template);
        domain.update.mockResolvedValue(template);
        const dto = {
            eventId: null,
            personTypeId: null,
            kind: 'rejected' as const,
            subject: 's',
            body: 'b',
        };

        await service.create(dto, '42');
        await service.update(
            { id: template.id },
            { subject: 's', body: 'b' },
            '42',
        );

        expect(domain.create).toHaveBeenCalledWith(dto, '42');
        expect(domain.update).toHaveBeenCalledWith(
            template.id,
            { subject: 's', body: 'b' },
            '42',
        );
    });

    it('returns the deleted template', async () => {
        domain.delete.mockResolvedValue(template);

        await expect(service.delete({ id: template.id })).resolves.toEqual({
            data: wire,
        });
    });

    it('wraps the preview', async () => {
        domain.preview.mockResolvedValue({ subject: 'a', body: 'b' });

        await expect(
            service.preview({ kind: 'accepted', subject: 'a', body: 'b' }),
        ).resolves.toEqual({ data: { subject: 'a', body: 'b' } });
    });
});
