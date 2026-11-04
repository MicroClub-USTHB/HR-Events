import { Injectable } from '@nestjs/common';
import type { EmailTemplateDto } from '@modules/email/dtos/email.template.dto';
import type { IEmailTemplate } from '@modules/email/interfaces/email.template.interface';

@Injectable()
export class EmailTemplateUtil {
    mapDto(template: IEmailTemplate): EmailTemplateDto {
        return {
            id: template.id,
            eventId: template.eventId,
            personTypeId: template.personTypeId,
            kind: template.kind,
            subject: template.subject,
            body: template.body,
            updatedBy: template.updatedBy,
        };
    }
}
