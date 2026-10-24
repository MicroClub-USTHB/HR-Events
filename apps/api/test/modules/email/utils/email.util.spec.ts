import type { IEmail } from '@modules/email/interfaces/email.interface';
import { EmailUtil } from '@modules/email/utils/email.util';

describe('EmailUtil', () => {
    it('maps a row to its wire DTO', () => {
        const email = {
            id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            name: 'Example',
        } as IEmail;

        expect(new EmailUtil().mapDto(email)).toEqual({
            id: email.id,
            name: 'Example',
        });
    });
});
