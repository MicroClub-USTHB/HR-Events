import { Injectable } from '@nestjs/common';
import type { EmailDto } from '@modules/email/dtos/email.dto';
import type { IEmail } from '@modules/email/interfaces/email.interface';

@Injectable()
export class EmailUtil {
    mapDto(email: IEmail): EmailDto {
        return { id: email.id, name: email.name };
    }
}
