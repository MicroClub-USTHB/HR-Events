import { Injectable } from '@nestjs/common';
import type { StaffDto } from '@modules/staff/dtos/staff.dto';
import type { IStaff } from '@modules/staff/interfaces/staff.interface';

@Injectable()
export class StaffUtil {
    mapDto(staff: IStaff): StaffDto {
        return {
            id: staff.id,
            eventId: staff.eventId,
            discordId: staff.discordId,
            department: staff.department,
            archivedAt: staff.archivedAt?.toISOString() ?? null,
        };
    }
}
