import { SubmissionStaffListRequestSchema } from '@modules/submission/dtos/request/submission.staff-list.request.dto';

const formId = '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11';

describe('SubmissionStaffListRequestDto', () => {
    it('parses the boolean and date filters', () => {
        const query = SubmissionStaffListRequestSchema.parse({
            formId,
            current: 'true',
            linked: 'false',
            dateFrom: '2026-11-01T00:00:00Z',
            dateTo: '2026-11-30T00:00:00Z',
        });

        expect(query.current).toBe(true);
        expect(query.linked).toBe(false);
        expect(query.dateFrom).toEqual(new Date('2026-11-01T00:00:00Z'));
    });

    it('requires a form id', () => {
        expect(() => SubmissionStaffListRequestSchema.parse({})).toThrow();
    });

    it('refuses a date range that ends before it starts', () => {
        expect(() =>
            SubmissionStaffListRequestSchema.parse({
                formId,
                dateFrom: '2026-11-30T00:00:00Z',
                dateTo: '2026-11-01T00:00:00Z',
            }),
        ).toThrow(/dateFrom must not be after dateTo/);
    });
});
