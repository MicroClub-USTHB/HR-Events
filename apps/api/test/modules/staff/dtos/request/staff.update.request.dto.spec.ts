import { StaffUpdateRequestSchema } from '@modules/staff/dtos/request/staff.update.request.dto';

describe('StaffUpdateRequestSchema', () => {
    it('only allows the department to change on update', () => {
        expect(
            StaffUpdateRequestSchema.parse({
                department: 'Design',
                discordId: '999999999999999999',
            }),
        ).toEqual({ department: 'Design' });
        expect(StaffUpdateRequestSchema.safeParse({}).success).toBe(false);
    });
});
