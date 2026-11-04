import type { z } from 'zod';
import { EnumEmailStatusCodeError as ContractStatusCodes } from '@hr-event/contracts';
import type {
    CreateEmailTemplateDto,
    EmailTemplateDto as ContractEmailTemplateDto,
    EmailTemplatePreviewDto as ContractEmailTemplatePreviewDto,
    PreviewEmailTemplateDto,
    UpdateEmailTemplateDto,
} from '@hr-event/contracts';
import type {
    EmailTemplateDto,
    EmailTemplatePreviewDto,
} from '@modules/email/dtos/email.template.dto';
import { EmailTemplateCreateRequestSchema } from '@modules/email/dtos/request/email.template.create.request.dto';
import { EmailTemplatePreviewRequestSchema } from '@modules/email/dtos/request/email.template.preview.request.dto';
import type { EmailTemplateUpdateRequestDto } from '@modules/email/dtos/request/email.template.update.request.dto';
import { EnumEmailStatusCodeError } from '@modules/email/enums/email.status-code.enum';

describe('email template DTOs', () => {
    it('match the wire types in @hr-event/contracts', () => {
        expectTypeOf<EmailTemplateDto>().toExtend<ContractEmailTemplateDto>();
        expectTypeOf<ContractEmailTemplateDto>().toExtend<EmailTemplateDto>();
        expectTypeOf<EmailTemplatePreviewDto>().toExtend<ContractEmailTemplatePreviewDto>();
        // What the web sends must be what the API accepts, and the other way round.
        expectTypeOf<CreateEmailTemplateDto>().toExtend<
            z.input<typeof EmailTemplateCreateRequestSchema>
        >();
        expectTypeOf<
            z.input<typeof EmailTemplateCreateRequestSchema>
        >().toExtend<CreateEmailTemplateDto>();
        expectTypeOf<EmailTemplateUpdateRequestDto>().toExtend<UpdateEmailTemplateDto>();
        expectTypeOf<UpdateEmailTemplateDto>().toExtend<EmailTemplateUpdateRequestDto>();
        expectTypeOf<PreviewEmailTemplateDto>().toExtend<
            z.input<typeof EmailTemplatePreviewRequestSchema>
        >();
        expectTypeOf<
            z.input<typeof EmailTemplatePreviewRequestSchema>
        >().toExtend<PreviewEmailTemplateDto>();
    });

    it('share one status code list with the contracts', () => {
        expect(EnumEmailStatusCodeError).toBe(ContractStatusCodes);
    });

    it('defaults the scope to the shared default', () => {
        const parsed = EmailTemplateCreateRequestSchema.parse({
            kind: 'accepted',
            subject: ' s ',
            body: 'b',
        });

        expect(parsed).toEqual({
            eventId: null,
            personTypeId: null,
            kind: 'accepted',
            subject: 's',
            body: 'b',
        });
    });

    it.each([
        { kind: 'other', subject: 's', body: 'b' },
        { kind: 'accepted', subject: '', body: 'b' },
        { kind: 'accepted', subject: 's', body: '   ' },
        { kind: 'accepted', subject: 's', body: 'b', eventId: 'nope' },
        { kind: 'accepted', subject: 'Hi\r\nBcc: x@y.z', body: 'b' },
    ])('rejects %j', input => {
        expect(EmailTemplateCreateRequestSchema.safeParse(input).success).toBe(
            false,
        );
    });

    it('keeps a body on several lines', () => {
        expect(
            EmailTemplateCreateRequestSchema.safeParse({
                kind: 'accepted',
                subject: 's',
                body: 'line 1\nline 2',
            }).success,
        ).toBe(true);
    });

    it('requires a kind, subject and body to preview', () => {
        expect(
            EmailTemplatePreviewRequestSchema.safeParse({ kind: 'accepted' })
                .success,
        ).toBe(false);
    });
});
