import type { ICheckin } from '@modules/checkin/interfaces/checkin.interface';
import { CheckinUtil } from '@modules/checkin/utils/checkin.util';

describe('CheckinUtil', () => {
    it('maps a row to its wire DTO', () => {
        const checkin = {
            id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            name: 'Example',
        } as ICheckin;

        expect(new CheckinUtil().mapDto(checkin)).toEqual({
            id: checkin.id,
            name: 'Example',
        });
    });
});
