import { CheckinStaffListRequestSchema } from '@modules/checkin/dtos/request/checkin.staff-list.request.dto';

describe('CheckinStaffListRequestDto', () => {
    it('requires an event and defaults the page', () => {
        const parsed = CheckinStaffListRequestSchema.parse({
            eventId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
        });

        expect(parsed).toEqual({
            eventId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            page: 1,
            pageSize: 20,
        });
    });

    it('refuses a query without an event', () => {
        expect(() => CheckinStaffListRequestSchema.parse({})).toThrow();
    });

    it('refuses a non-uuid event', () => {
        expect(() =>
            CheckinStaffListRequestSchema.parse({ eventId: 'not-a-uuid' }),
        ).toThrow();
    });
});
