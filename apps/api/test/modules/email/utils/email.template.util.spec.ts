import { EmailTemplateUtil } from '@modules/email/utils/email.template.util';
import type { IEmailTemplate } from '@modules/email/interfaces/email.template.interface';

describe('EmailTemplateUtil', () => {
    it('maps a template to its wire shape without timestamps', () => {
        const template: IEmailTemplate = {
            id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            eventId: null,
            personTypeId: null,
            kind: 'accepted',
            subject: 's',
            body: 'b',
            updatedBy: '123',
            createdAt: new Date(),
            updatedAt: new Date(),
        };

        expect(new EmailTemplateUtil().mapDto(template)).toEqual({
            id: template.id,
            eventId: null,
            personTypeId: null,
            kind: 'accepted',
            subject: 's',
            body: 'b',
            updatedBy: '123',
        });
    });
});
