import { CheckinReissueRequestSchema } from '@modules/checkin/dtos/request/checkin.reissue.request.dto';

describe('CheckinReissueRequestDto', () => {
    it('accepts an event person id', () => {
        expect(
            CheckinReissueRequestSchema.parse({
                eventPersonId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            }),
        ).toEqual({
            eventPersonId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
        });
    });

    it('refuses a non-uuid event person id', () => {
        expect(() =>
            CheckinReissueRequestSchema.parse({ eventPersonId: 'nope' }),
        ).toThrow();
    });
});
