import { Injectable } from '@nestjs/common';
import type { CheckinDto } from '@modules/checkin/dtos/checkin.dto';
import type { ICheckin } from '@modules/checkin/interfaces/checkin.interface';

@Injectable()
export class CheckinUtil {
    mapDto(checkin: ICheckin): CheckinDto {
        return { id: checkin.id, name: checkin.name };
    }
}
