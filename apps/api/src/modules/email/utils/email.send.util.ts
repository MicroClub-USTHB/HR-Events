import { Injectable } from '@nestjs/common';
import {
    EmailQrContentId,
    EmailQrFilename,
    EmailSendBaseBackoffSeconds,
    EmailTemplateQrPreviewValue,
} from '@modules/email/constants/email.constant';
import type { EmailDeliveryDto } from '@modules/email/dtos/email.send.dto';
import type { IEmailAttachment } from '@common/email/interfaces/email.interface';
import type { IEmailSend } from '@modules/email/interfaces/email.send.interface';
import { EnumWorkflowStageKind } from '@modules/workflow/enums/workflow.stage-kind.enum';
import type { EmailTemplateKind } from '@hr-event/contracts';

const DataUrlPattern = /^data:([^;,]+);base64,(.*)$/s;

@Injectable()
export class EmailSendUtil {
    mapDto(send: IEmailSend): EmailDeliveryDto {
        return {
            id: send.id,
            eventId: send.eventId,
            eventPersonId: send.eventPersonId,
            kind: send.kind,
            status: send.status,
            attempts: send.attempts,
            recipientEmail: send.recipientEmail,
            recipientName: send.recipientName,
            errorSummary: send.lastError,
            sentAt: send.sentAt?.toISOString() ?? null,
            createdBy: send.createdBy,
            createdAt: send.createdAt.toISOString(),
            updatedAt: send.updatedAt.toISOString(),
        };
    }

    /** Key that makes one row per event person and kind. */
    idempotencyKey(eventPersonId: string, kind: EmailTemplateKind): string {
        return `${eventPersonId}:${kind}`;
    }

    /** The stage kind whose event persons receive this email kind. */
    stageKindOfEmailKind(kind: EmailTemplateKind): EnumWorkflowStageKind {
        return EnumWorkflowStageKind[kind];
    }

    /** Exponential: the first retry waits the base, every further one doubles. */
    backoffSeconds(attempts: number): number {
        return EmailSendBaseBackoffSeconds * 2 ** (attempts - 1);
    }

    /** Swaps the QR placeholder of a rendered acceptance body for the inline image. */
    insertQrImage(html: string): string {
        return html.replaceAll(
            EmailTemplateQrPreviewValue,
            `<img src="cid:${EmailQrContentId}" alt="QR code" />`,
        );
    }

    /** Decodes a PNG data URL into the inline attachment of an acceptance email. */
    qrAttachment(dataUrl: string): IEmailAttachment {
        const match = DataUrlPattern.exec(dataUrl);

        return {
            filename: EmailQrFilename,
            content: Buffer.from(match?.[2] ?? '', 'base64'),
            contentType: match?.[1] ?? 'image/png',
            contentId: EmailQrContentId,
        };
    }
}
