import type { IForm } from '@modules/form/interfaces/form.interface';
import { FormUtil } from '@modules/form/utils/form.util';

describe('FormUtil', () => {
    it('maps a row to its wire DTO', () => {
        const form = {
            id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            name: 'Example',
        } as IForm;

        expect(new FormUtil().mapDto(form)).toEqual({
            id: form.id,
            name: 'Example',
        });
    });
});
