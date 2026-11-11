import { CheckinScanRequestSchema } from '@modules/checkin/dtos/request/checkin.scan.request.dto';
import { CheckinTokenMaxLength } from '@modules/checkin/constants/checkin.constant';

describe('CheckinScanRequestDto', () => {
    it('accepts a token and an event', () => {
        expect(
            CheckinScanRequestSchema.parse({
                token: 'kJx8somelongtoken',
                eventId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            }),
        ).toEqual({
            token: 'kJx8somelongtoken',
            eventId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
        });
    });

    it('refuses an empty token', () => {
        expect(() =>
            CheckinScanRequestSchema.parse({
                token: '   ',
                eventId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            }),
        ).toThrow();
    });

    it('refuses a token past the length bound', () => {
        expect(() =>
            CheckinScanRequestSchema.parse({
                token: 'x'.repeat(CheckinTokenMaxLength + 1),
                eventId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            }),
        ).toThrow();
    });

    it('refuses a non-uuid event', () => {
        expect(() =>
            CheckinScanRequestSchema.parse({ token: 'token', eventId: 'nope' }),
        ).toThrow();
    });
});
