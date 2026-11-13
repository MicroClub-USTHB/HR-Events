import { describe, expect, expectTypeOf, it } from 'vitest';
import type {
    CreateFormDto,
    CreateFormFieldDto,
    FormDetailDto as ContractFormDetailDto,
    FormDto as ContractFormDto,
    FormFieldDto as ContractFormFieldDto,
    LinkWebhookDto,
    PublicFormDto as ContractPublicFormDto,
    PublicFormFieldDto as ContractPublicFormFieldDto,
    ReorderFormFieldsDto,
    UpdateFormDto,
    UpdateFormFieldDto,
} from '@hr-event/contracts';
import { EnumFormStatusCodeError as ContractStatusCodes } from '@hr-event/contracts';
import type { FormDetailDto, FormDto } from '@modules/form/dtos/form.dto';
import type { FormFieldDto } from '@modules/form/dtos/form.field.dto';
import type {
    PublicFormDto,
    PublicFormFieldDto,
} from '@modules/form/dtos/form.public.dto';
import type { FormCreateRequestDto } from '@modules/form/dtos/request/form.create.request.dto';
import { FormFieldCreateRequestSchema } from '@modules/form/dtos/request/form.field-create.request.dto';
import type { FormFieldCreateRequestDto } from '@modules/form/dtos/request/form.field-create.request.dto';
import type { FormFieldReorderRequestDto } from '@modules/form/dtos/request/form.field-reorder.request.dto';
import type { FormFieldUpdateRequestDto } from '@modules/form/dtos/request/form.field-update.request.dto';
import type { FormLinkWebhookRequestDto } from '@modules/form/dtos/request/form.link-webhook.request.dto';
import type { FormUpdateRequestDto } from '@modules/form/dtos/request/form.update.request.dto';
import { EnumFormStatusCodeError } from '@modules/form/enums/form.status-code.enum';

describe('Form DTOs', () => {
    it('match the wire types in @hr-event/contracts', () => {
        expectTypeOf<FormDto>().toExtend<ContractFormDto>();
        expectTypeOf<FormDetailDto>().toExtend<ContractFormDetailDto>();
        expectTypeOf<FormFieldDto>().toExtend<ContractFormFieldDto>();

        expectTypeOf<FormCreateRequestDto>().toExtend<CreateFormDto>();
        expectTypeOf<FormUpdateRequestDto>().toExtend<UpdateFormDto>();

        expectTypeOf<FormFieldCreateRequestDto>().toExtend<CreateFormFieldDto>();
        expectTypeOf<FormFieldUpdateRequestDto>().toExtend<UpdateFormFieldDto>();

        expectTypeOf<FormFieldReorderRequestDto>().toExtend<ReorderFormFieldsDto>();
        expectTypeOf<FormLinkWebhookRequestDto>().toExtend<LinkWebhookDto>();
        expectTypeOf<PublicFormDto>().toExtend<ContractPublicFormDto>();
        expectTypeOf<PublicFormFieldDto>().toExtend<ContractPublicFormFieldDto>();
    });

    it('share one status code list with the contracts', () => {
        expect(EnumFormStatusCodeError).toBe(ContractStatusCodes);
    });

    it('accepts only field keys MCID accepts (no leading digit)', () => {
        const body = {
            formId: '0b6f6a3e-4f5d-4a3b-9c2e-1d2f3a4b5c6d',
            type: 'short_text',
            label: 'Team',
        };

        expect(
            FormFieldCreateRequestSchema.safeParse({ ...body, key: 'team_2' })
                .success,
        ).toBe(true);
        expect(
            FormFieldCreateRequestSchema.safeParse({ ...body, key: '2team' })
                .success,
        ).toBe(false);
    });
});
