import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@common/database/services/database.service';
import { DatabaseUtil } from '@common/database/utils/database.util';
import type { McidCreatedWebhookDto } from '@common/mcid/dtos/mcid.dto';
import { McidResponseException } from '@common/mcid/exceptions/mcid.response.exception';
import { McidUnauthorizedException } from '@common/mcid/exceptions/mcid.unauthorized.exception';
import { McidWebhookService } from '@common/mcid/services/mcid.webhook.service';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import { SecretService } from '@common/secret/services/secret.service';
import { EventDomain } from '@modules/event/domains/event.domain';
import { EventArchivedException } from '@modules/event/exceptions/event.archived.exception';
import {
    FormClientRefFieldKey,
    FormDescriptionMaxLength,
    FormReservedDiscordFieldKey,
    FormShortTextMaxLength,
} from '@modules/form/constants/form.constant';
import { EnumFormFieldType } from '@modules/form/enums/form.field-type.enum';
import { EnumFormPurpose } from '@modules/form/enums/form.purpose.enum';
import { EnumFormStatus } from '@modules/form/enums/form.status.enum';
import { FormArchivedException } from '@modules/form/exceptions/form.archived.exception';
import { FormClosedException } from '@modules/form/exceptions/form.closed.exception';
import { FormFieldNotFoundException } from '@modules/form/exceptions/form.field-not-found.exception';
import { FormFieldReorderInvalidException } from '@modules/form/exceptions/form.field-reorder-invalid.exception';
import { FormFieldTypeDisabledException } from '@modules/form/exceptions/form.field-type-disabled.exception';
import { FormInvalidFieldSetException } from '@modules/form/exceptions/form.invalid-field-set.exception';
import { FormInvalidStatusTransitionException } from '@modules/form/exceptions/form.invalid-status-transition.exception';
import { FormNotFoundException } from '@modules/form/exceptions/form.not-found.exception';
import { FormNotReadyToOpenException } from '@modules/form/exceptions/form.not-ready-to-open.exception';
import { FormSchemaLockedException } from '@modules/form/exceptions/form.schema-locked.exception';
import { FormSlugLockedException } from '@modules/form/exceptions/form.slug-locked.exception';
import { FormSlugTakenException } from '@modules/form/exceptions/form.slug-taken.exception';
import { FormWebhookNotLinkedException } from '@modules/form/exceptions/form.webhook-not-linked.exception';
import { FormWebhookSyncUnavailableException } from '@modules/form/exceptions/form.webhook-sync-unavailable.exception';
import { FormWorkflowEventMismatchException } from '@modules/form/exceptions/form.workflow-event-mismatch.exception';
import { FormWorkflowRequiredException } from '@modules/form/exceptions/form.workflow-required.exception';
import type {
    IFormField,
    IFormFieldInsert,
} from '@modules/form/interfaces/form.field.interface';
import type { IFormFieldSettings } from '@modules/form/interfaces/form.field.settings.interface';
import type {
    IForm,
    IFormInsert,
    IFormWithFields,
} from '@modules/form/interfaces/form.interface';
import type { IFormListFilter } from '@modules/form/interfaces/form.repository.interface';
import type { PublicFormDto } from '@modules/form/dtos/form.public.dto';
import { FormFieldRepository } from '@modules/form/repositories/form.field.repository';
import { FormRepository } from '@modules/form/repositories/form.repository';
import { FormMcidSchemaUtil } from '@modules/form/utils/form.mcid-schema.util';
import { TeamDomain } from '@modules/team/domains/team.domain';
import { WorkflowDomain } from '@modules/workflow/domains/workflow.domain';

export interface IFormCreateInput {
    eventId: string;
    workflowId?: string | null;
    purpose: EnumFormPurpose;
    name: string;
    description?: string | null;
    slug: string;
}

export interface IFormUpdateInput {
    name?: string;
    description?: string | null;
    workflowId?: string | null;
    slug?: string;
}

export interface IFormFieldCreateInput {
    formId: string;
    key: string;
    type: EnumFormFieldType;
    label: string;
    helpText?: string | null;
    required: boolean;
    options?: string[] | null;
    settings?: IFormFieldSettings | null;
}

export interface IFormFieldUpdateInput {
    label?: string;
    helpText?: string | null;
    required?: boolean;
    options?: string[] | null;
    settings?: IFormFieldSettings | null;
}

@Injectable()
export class FormDomain {
    constructor(
        private readonly formRepository: FormRepository,
        private readonly formFieldRepository: FormFieldRepository,
        private readonly eventDomain: EventDomain,
        private readonly workflowDomain: WorkflowDomain,
        private readonly teamDomain: TeamDomain,
        private readonly secretService: SecretService,
        private readonly mcidWebhookService: McidWebhookService,
        private readonly databaseService: DatabaseService,
        private readonly formMcidSchemaUtil: FormMcidSchemaUtil,
        private readonly databaseUtil: DatabaseUtil,
    ) {}

    private normalizeSlug(slug: string): string {
        return slug.trim().toLowerCase();
    }

    /**
     * Every write needs a live form of a live event: an archived event is read-only, forms included.
     */
    private async assertWritable(form: IForm): Promise<void> {
        if (form.archivedAt !== null) {
            throw new FormArchivedException();
        }
        await this.assertEventValid(form.eventId);
    }

    /**
     * Once a form has been opened, its MCID webhook schema is registered:
     * a closed form can be reopened, so the lock holds for `closed` too.
     */
    private assertSchemaEditable(form: IForm): void {
        if (form.status !== EnumFormStatus.draft) {
            throw new FormSchemaLockedException();
        }
    }

    private async assertEventValid(eventId: string): Promise<void> {
        const event = await this.eventDomain.getOneById(eventId);
        if (event.archivedAt) {
            throw new EventArchivedException();
        }
    }

    private async assertWorkflowValid(
        eventId: string,
        workflowId: string,
    ): Promise<void> {
        const workflow = await this.workflowDomain.getOneById(workflowId);
        if (workflow.eventId !== eventId) {
            throw new FormWorkflowEventMismatchException();
        }
    }

    private async assertSlugAvailable(
        slug: string,
        excludeFormId?: string,
    ): Promise<void> {
        const existing = await this.formRepository.findOneBySlug(slug);
        if (existing && existing.id !== excludeFormId) {
            throw new FormSlugTakenException();
        }
    }

    /**
     * Which constraints fit which type: text lengths, number bounds, date bounds. Anything else is refused, so a
     * stored constraint always means something to the validator and to the MCID schema.
     */
    private assertSettingsValid(
        type: EnumFormFieldType,
        settings?: IFormFieldSettings | null,
    ): void {
        if (!settings || Object.keys(settings).length === 0) {
            return;
        }
        const allowedKeys: Record<string, string[]> = {
            [EnumFormFieldType.short_text]: ['minLength', 'maxLength'],
            [EnumFormFieldType.long_text]: ['minLength', 'maxLength'],
            [EnumFormFieldType.number]: ['min', 'max', 'integer'],
            [EnumFormFieldType.date]: ['min', 'max'],
        };
        const allowed = allowedKeys[type] ?? [];
        const unknownKey = Object.keys(settings).find(
            key => !allowed.includes(key),
        );
        if (unknownKey !== undefined) {
            throw new FormInvalidFieldSetException(
                allowed.length === 0
                    ? `A ${type} field takes no constraints`
                    : `A ${type} field cannot have "${unknownKey}" (allowed: ${allowed.join(', ')})`,
            );
        }

        if (type === EnumFormFieldType.number) {
            const { min, max } = settings;
            if (
                (min !== undefined && typeof min !== 'number') ||
                (max !== undefined && typeof max !== 'number')
            ) {
                throw new FormInvalidFieldSetException(
                    'The bounds of a number field must be numbers',
                );
            }
        }
        if (type === EnumFormFieldType.date) {
            const { min, max } = settings;
            if (
                (min !== undefined && typeof min !== 'string') ||
                (max !== undefined && typeof max !== 'string')
            ) {
                throw new FormInvalidFieldSetException(
                    'The bounds of a date field must be days (YYYY-MM-DD)',
                );
            }
        }
        if (
            settings.min !== undefined &&
            settings.max !== undefined &&
            settings.min > settings.max
        ) {
            throw new FormInvalidFieldSetException(
                'The minimum cannot be above the maximum',
            );
        }

        const { minLength, maxLength } = settings;
        if (
            minLength !== undefined &&
            maxLength !== undefined &&
            minLength > maxLength
        ) {
            throw new FormInvalidFieldSetException(
                'The minimum length cannot be above the maximum length',
            );
        }
        const cap =
            type === EnumFormFieldType.short_text
                ? FormShortTextMaxLength
                : FormDescriptionMaxLength;
        if (maxLength !== undefined && maxLength > cap) {
            throw new FormInvalidFieldSetException(
                `The maximum length cannot be above ${cap} characters`,
            );
        }
    }

    private assertOptionsValid(
        type: EnumFormFieldType,
        options?: string[] | null,
    ): void {
        const isChoice =
            type === EnumFormFieldType.single_choice ||
            type === EnumFormFieldType.multiple_choice ||
            type === EnumFormFieldType.dropdown;

        if (type === EnumFormFieldType.team && options?.length) {
            throw new FormInvalidFieldSetException(
                "A team field lists the event's teams: it takes no options",
            );
        }

        if (isChoice) {
            if (!options || options.length < 2) {
                throw new FormInvalidFieldSetException(
                    'Choice fields must define at least two options',
                );
            }
            const uniqueOptions = new Set(options.map(o => o.trim()));
            if (uniqueOptions.size !== options.length) {
                throw new FormInvalidFieldSetException(
                    'Choice options must be unique',
                );
            }
        }
    }

    /** A team field: one per form, on a registration form whose workflow is for participants. */
    private async assertTeamFieldAllowed(form: IForm): Promise<void> {
        if (
            form.purpose !== EnumFormPurpose.registration ||
            !form.workflowId ||
            !(await this.workflowDomain.isParticipantWorkflow(form.workflowId))
        ) {
            throw new FormInvalidFieldSetException(
                'A team field needs a registration form whose workflow is for participants',
            );
        }
        const fields = await this.formFieldRepository.findAllByFormId(form.id);
        if (fields.some(f => f.type === EnumFormFieldType.team)) {
            throw new FormInvalidFieldSetException(
                'A form has at most one team field',
            );
        }
    }

    private createInTx(
        input: IFormCreateInput,
        normalizedSlug: string,
        isDiscordRequired: boolean,
    ): Promise<IFormWithFields> {
        return this.databaseService.withTransaction(async tx => {
            const formInsert: IFormInsert = {
                eventId: input.eventId,
                workflowId: input.workflowId ?? null,
                purpose: input.purpose,
                name: input.name.trim(),
                description: input.description?.trim() ?? null,
                slug: normalizedSlug,
                status: EnumFormStatus.draft,
            };

            const form = await this.formRepository.createInTx(tx, formInsert);

            const discordFieldInsert: IFormFieldInsert = {
                formId: form.id,
                key: FormReservedDiscordFieldKey,
                type: EnumFormFieldType.short_text,
                label: 'Discord ID',
                helpText: null,
                required: isDiscordRequired,
                options: null,
                position: 1,
            };

            const discordField = await this.formFieldRepository.createInTx(
                tx,
                discordFieldInsert,
            );

            return {
                ...form,
                fields: [discordField],
            };
        });
    }

    private toWebhookSyncError(error: unknown, slug: string): unknown {
        if (error instanceof McidUnauthorizedException) {
            return new FormWebhookSyncUnavailableException(
                'MCID refused the project key or its manage_inbound_webhooks scope on this server',
            );
        }
        if (!(error instanceof McidResponseException)) {
            return error;
        }
        switch (error.responseStatus) {
            // MCID answers 404 until the project API can create webhooks (M2, MCDI#241).
            case 404:
                return new FormWebhookSyncUnavailableException();
            case 409:
                return new FormWebhookSyncUnavailableException(
                    `MCID already has a webhook with the link "${slug}": change the form's link, or link that webhook by hand`,
                );
            case 422:
                return new FormWebhookSyncUnavailableException(
                    `MCID refused the form's fields as a webhook schema (${error.message})`,
                );
            case 400:
                return new FormWebhookSyncUnavailableException(
                    `MCID refused the webhook request (${error.message})`,
                );
            default:
                return error;
        }
    }

    async getListOffsetByStaff(
        params: IPaginationOffsetParams,
        filter: IFormListFilter,
    ): Promise<IResponsePaginationReturn<IForm>> {
        return this.formRepository.findWithPaginationOffsetByStaff(
            params,
            filter,
        );
    }

    async getOneById(id: string): Promise<IFormWithFields> {
        const form = await this.formRepository.findOneById(id);
        if (!form) {
            throw new FormNotFoundException();
        }

        const fields = await this.formFieldRepository.findAllByFormId(id);

        return {
            ...form,
            fields,
        };
    }

    async create(input: IFormCreateInput): Promise<IFormWithFields> {
        await this.assertEventValid(input.eventId);

        if (
            input.purpose === EnumFormPurpose.registration &&
            !input.workflowId
        ) {
            throw new FormWorkflowRequiredException();
        }

        if (input.workflowId) {
            await this.assertWorkflowValid(input.eventId, input.workflowId);
        }

        const normalizedSlug = this.normalizeSlug(input.slug);
        await this.assertSlugAvailable(normalizedSlug);

        let isDiscordRequired = false;
        if (input.workflowId) {
            isDiscordRequired = await this.workflowDomain.isDiscordIdRequired(
                input.workflowId,
            );
        }

        try {
            return await this.createInTx(
                input,
                normalizedSlug,
                isDiscordRequired,
            );
        } catch (error) {
            if (this.databaseUtil.isUniqueViolation(error)) {
                throw new FormSlugTakenException();
            }
            throw error;
        }
    }

    async update(id: string, input: IFormUpdateInput): Promise<IForm> {
        const form = await this.formRepository.findOneById(id);
        if (!form) {
            throw new FormNotFoundException();
        }

        await this.assertWritable(form);

        const updateData: Partial<IFormInsert> = {};

        if (input.name !== undefined) {
            updateData.name = input.name.trim();
        }
        if (input.description !== undefined) {
            updateData.description = input.description
                ? input.description.trim()
                : null;
        }

        if (input.slug !== undefined) {
            const normalizedSlug = this.normalizeSlug(input.slug);
            if (normalizedSlug !== form.slug) {
                // The slug is the public link: once opened it may be shared.
                if (form.status !== EnumFormStatus.draft) {
                    throw new FormSlugLockedException();
                }
                await this.assertSlugAvailable(normalizedSlug, id);
                updateData.slug = normalizedSlug;
            }
        }

        if (
            input.workflowId !== undefined &&
            input.workflowId !== form.workflowId
        ) {
            if (form.status !== EnumFormStatus.draft) {
                throw new FormSchemaLockedException();
            }
            if (
                form.purpose === EnumFormPurpose.registration &&
                !input.workflowId
            ) {
                throw new FormWorkflowRequiredException();
            }
            if (input.workflowId) {
                await this.assertWorkflowValid(form.eventId, input.workflowId);
                const isDiscordRequired =
                    await this.workflowDomain.isDiscordIdRequired(
                        input.workflowId,
                    );
                if (isDiscordRequired) {
                    const existingDiscord =
                        await this.formFieldRepository.findOneByFormIdAndKey(
                            id,
                            FormReservedDiscordFieldKey,
                        );
                    if (!existingDiscord) {
                        const count =
                            await this.formFieldRepository.countByFormId(id);
                        await this.formFieldRepository.create({
                            formId: id,
                            key: FormReservedDiscordFieldKey,
                            label: 'Discord ID',
                            type: EnumFormFieldType.short_text,
                            required: true,
                            options: null,
                            position: count + 1,
                        });
                    } else if (!existingDiscord.required) {
                        await this.formFieldRepository.updateById(
                            existingDiscord.id,
                            {
                                required: true,
                            },
                        );
                    }
                }
            }
            updateData.workflowId = input.workflowId ?? null;
        }

        let updated: IForm | null;
        try {
            updated = await this.formRepository.updateById(id, updateData);
        } catch (error) {
            if (this.databaseUtil.isUniqueViolation(error)) {
                throw new FormSlugTakenException();
            }
            throw error;
        }
        if (!updated) {
            throw new FormNotFoundException();
        }

        return updated;
    }

    async archive(id: string): Promise<IForm> {
        const form = await this.formRepository.findOneById(id);
        if (!form) {
            throw new FormNotFoundException();
        }

        if (form.archivedAt !== null) {
            return form;
        }
        await this.assertEventValid(form.eventId);

        const updated = await this.formRepository.updateById(id, {
            archivedAt: new Date(),
        });

        if (!updated) {
            throw new FormNotFoundException();
        }

        return updated;
    }

    async createField(input: IFormFieldCreateInput): Promise<IFormField> {
        const form = await this.formRepository.findOneById(input.formId);
        if (!form) {
            throw new FormNotFoundException();
        }

        await this.assertWritable(form);
        this.assertSchemaEditable(form);

        if (input.type === EnumFormFieldType.file) {
            throw new FormFieldTypeDisabledException();
        }

        const trimmedKey = input.key.trim();
        if (trimmedKey === FormReservedDiscordFieldKey) {
            throw new FormInvalidFieldSetException(
                'The discord_id field is reserved and already present',
            );
        }
        if (trimmedKey === FormClientRefFieldKey) {
            throw new FormInvalidFieldSetException(
                'The client_ref key is reserved by the platform',
            );
        }

        const existingKey =
            await this.formFieldRepository.findOneByFormIdAndKey(
                input.formId,
                trimmedKey,
            );
        if (existingKey) {
            throw new FormInvalidFieldSetException(
                'Field key must be unique within the form',
            );
        }

        this.assertOptionsValid(input.type, input.options);
        this.assertSettingsValid(input.type, input.settings);

        if (input.type === EnumFormFieldType.team) {
            await this.assertTeamFieldAllowed(form);
        }

        const currentCount = await this.formFieldRepository.countByFormId(
            input.formId,
        );

        const fieldInsert: IFormFieldInsert = {
            formId: input.formId,
            key: trimmedKey,
            type: input.type,
            label: input.label.trim(),
            helpText: input.helpText ? input.helpText.trim() : null,
            required: input.required,
            options: input.options ? input.options.map(o => o.trim()) : null,
            settings:
                input.settings && Object.keys(input.settings).length > 0
                    ? input.settings
                    : null,
            position: currentCount + 1,
        };

        return this.formFieldRepository.create(fieldInsert);
    }

    async updateField(
        fieldId: string,
        input: IFormFieldUpdateInput,
    ): Promise<IFormField> {
        const field = await this.formFieldRepository.findOneById(fieldId);
        if (!field) {
            throw new FormFieldNotFoundException();
        }

        const form = await this.formRepository.findOneById(field.formId);
        if (!form) {
            throw new FormNotFoundException();
        }

        await this.assertWritable(form);

        // Making a field mandatory or changing choice options would no longer
        // match the schema registered on the MCID webhook.
        const tightensRequired = input.required === true && !field.required;
        if (
            tightensRequired ||
            input.options !== undefined ||
            input.settings !== undefined
        ) {
            this.assertSchemaEditable(form);
        }

        if (
            field.key === FormReservedDiscordFieldKey &&
            input.required !== undefined
        ) {
            if (form.workflowId) {
                const isDiscordRequired =
                    await this.workflowDomain.isDiscordIdRequired(
                        form.workflowId,
                    );
                if (isDiscordRequired && !input.required) {
                    throw new FormInvalidFieldSetException(
                        'discord_id is mandatory and cannot be made optional for this workflow',
                    );
                }
            }
        }

        const updateData: Partial<IFormFieldInsert> = {};

        if (input.label !== undefined) {
            updateData.label = input.label.trim();
        }
        if (input.helpText !== undefined) {
            updateData.helpText = input.helpText ? input.helpText.trim() : null;
        }
        if (input.required !== undefined) {
            updateData.required = input.required;
        }
        if (input.options !== undefined) {
            this.assertOptionsValid(field.type, input.options);
            updateData.options = input.options
                ? input.options.map(o => o.trim())
                : null;
        }

        if (input.settings !== undefined) {
            this.assertSettingsValid(field.type, input.settings);
            updateData.settings =
                input.settings && Object.keys(input.settings).length > 0
                    ? input.settings
                    : null;
        }

        const updated = await this.formFieldRepository.updateById(
            fieldId,
            updateData,
        );

        if (!updated) {
            throw new FormFieldNotFoundException();
        }

        return updated;
    }

    async deleteField(fieldId: string): Promise<boolean> {
        const field = await this.formFieldRepository.findOneById(fieldId);
        if (!field) {
            throw new FormFieldNotFoundException();
        }

        const form = await this.formRepository.findOneById(field.formId);
        if (!form) {
            throw new FormNotFoundException();
        }

        await this.assertWritable(form);
        this.assertSchemaEditable(form);

        if (field.key === FormReservedDiscordFieldKey) {
            throw new FormInvalidFieldSetException(
                'The reserved discord_id field cannot be deleted',
            );
        }

        // Read before the transaction: a read on the pool cannot see the
        // uncommitted delete, so the deleted field is filtered out here.
        const remaining = (
            await this.formFieldRepository.findAllByFormId(form.id)
        ).filter(f => f.id !== fieldId);
        const updates = remaining.map((f, index) => ({
            id: f.id,
            position: index + 1,
        }));

        return this.databaseService.withTransaction(async tx => {
            const deleted = await this.formFieldRepository.deleteByIdInTx(
                tx,
                fieldId,
            );

            await this.formFieldRepository.reorderInTx(tx, updates);

            return deleted;
        });
    }

    async reorderFields(
        formId: string,
        fieldIds: string[],
    ): Promise<IFormField[]> {
        const form = await this.formRepository.findOneById(formId);
        if (!form) {
            throw new FormNotFoundException();
        }

        await this.assertWritable(form);

        const fields = await this.formFieldRepository.findAllByFormId(formId);
        if (fieldIds.length !== fields.length) {
            throw new FormFieldReorderInvalidException();
        }

        const fieldIdSet = new Set(fields.map(f => f.id));
        for (const id of fieldIds) {
            if (!fieldIdSet.has(id)) {
                throw new FormFieldReorderInvalidException();
            }
        }

        const updates = fieldIds.map((id, index) => ({
            id,
            position: index + 1,
        }));

        await this.databaseService.withTransaction(async tx => {
            await this.formFieldRepository.reorderInTx(tx, updates);
        });

        return this.formFieldRepository.findAllByFormId(formId);
    }

    async open(id: string): Promise<IForm> {
        const form = await this.formRepository.findOneById(id);
        if (!form) {
            throw new FormNotFoundException();
        }

        await this.assertWritable(form);

        if (form.status === EnumFormStatus.open) {
            return form;
        }

        const fields = await this.formFieldRepository.findAllByFormId(id);
        if (fields.length === 0) {
            throw new FormNotReadyToOpenException('Form has no fields');
        }

        if (form.purpose === EnumFormPurpose.registration) {
            if (!form.workflowId) {
                throw new FormWorkflowRequiredException();
            }
            await this.workflowDomain.getIntakeStage(form.workflowId);
        }

        // S7: discord_id is mandatory whenever the workflow is for staff or
        // participants, whatever the form's purpose.
        if (form.workflowId) {
            const isDiscordRequired =
                await this.workflowDomain.isDiscordIdRequired(form.workflowId);
            if (isDiscordRequired) {
                const discordField = fields.find(
                    f => f.key === FormReservedDiscordFieldKey,
                );
                if (!discordField || !discordField.required) {
                    throw new FormNotReadyToOpenException(
                        'Form requires a mandatory discord_id field',
                    );
                }
            }
        }

        // The workflow can change while the form is a draft: re-check the team field's rule.
        if (
            fields.some(f => f.type === EnumFormFieldType.team) &&
            (form.purpose !== EnumFormPurpose.registration ||
                !form.workflowId ||
                !(await this.workflowDomain.isParticipantWorkflow(
                    form.workflowId,
                )))
        ) {
            throw new FormNotReadyToOpenException(
                'A team field needs a registration form whose workflow is for participants',
            );
        }

        // The form is valid: make sure it has its MCID webhook. HR never creates it by hand: opening a form that has
        // none (or whose webhook is gone) creates it from the fields, so a new form's URL simply starts working.
        if (!form.webhookId || !form.webhookSecretEnc || form.webhookGoneAt) {
            const synced = await this.syncWebhook(id);
            if (
                !synced.webhookId ||
                !synced.webhookSecretEnc ||
                synced.webhookGoneAt
            ) {
                throw new FormWebhookNotLinkedException();
            }
        }

        const updated = await this.formRepository.updateById(id, {
            status: EnumFormStatus.open,
        });

        if (!updated) {
            throw new FormNotFoundException();
        }

        return updated;
    }

    async close(id: string): Promise<IForm> {
        const form = await this.formRepository.findOneById(id);
        if (!form) {
            throw new FormNotFoundException();
        }

        await this.assertWritable(form);

        if (form.status === EnumFormStatus.draft) {
            throw new FormInvalidStatusTransitionException();
        }

        if (form.status === EnumFormStatus.closed) {
            return form;
        }

        const updated = await this.formRepository.updateById(id, {
            status: EnumFormStatus.closed,
        });

        if (!updated) {
            throw new FormNotFoundException();
        }

        return updated;
    }

    async linkWebhook(
        id: string,
        webhookId: string,
        signingSecret: string,
    ): Promise<IForm> {
        const form = await this.formRepository.findOneById(id);
        if (!form) {
            throw new FormNotFoundException();
        }

        await this.assertWritable(form);

        const trimmedSecret = signingSecret.trim();
        const encryptedSecret = this.secretService.encrypt(trimmedSecret);

        const updated = await this.formRepository.updateById(id, {
            webhookId: webhookId.trim(),
            webhookSecretEnc: encryptedSecret,
            webhookGoneAt: null,
        });

        if (!updated) {
            throw new FormNotFoundException();
        }

        return updated;
    }

    async syncWebhook(id: string): Promise<IForm> {
        const form = await this.formRepository.findOneById(id);
        if (!form) {
            throw new FormNotFoundException();
        }

        await this.assertWritable(form);

        const fields = await this.formFieldRepository.findAllByFormId(id);
        const schema = this.formMcidSchemaUtil.buildMcidSchema(
            fields,
        ) as unknown as Record<string, unknown>;

        // One webhook per form: syncing again updates it, so its id and secret stay.
        if (form.webhookId && !form.webhookGoneAt) {
            try {
                await this.mcidWebhookService.updateProjectWebhook(
                    form.webhookId,
                    { name: form.name, schema },
                );

                return form;
            } catch (error) {
                // MCID no longer has it: create a new one below.
                if (!(
                    error instanceof McidResponseException &&
                    error.responseStatus === 404
                )) {
                    throw this.toWebhookSyncError(error, form.slug);
                }
            }
        }

        let createdWebhook: McidCreatedWebhookDto;
        try {
            createdWebhook = await this.mcidWebhookService.createProjectWebhook(
                { name: form.name, slug: form.slug, schema },
            );
        } catch (error) {
            throw this.toWebhookSyncError(error, form.slug);
        }

        const encryptedSecret = this.secretService.encrypt(
            createdWebhook.signingSecret,
        );

        const updated = await this.formRepository.updateById(id, {
            webhookId: createdWebhook.id,
            webhookSecretEnc: encryptedSecret,
            webhookGoneAt: null,
        });

        if (!updated) {
            throw new FormNotFoundException();
        }

        return updated;
    }

    async markWebhookGone(id: string): Promise<IForm> {
        const form = await this.formRepository.findOneById(id);
        if (!form) {
            throw new FormNotFoundException();
        }

        // Keep the first 410: HR needs to know since when the webhook is gone.
        if (form.webhookGoneAt) {
            return form;
        }

        const updated = await this.formRepository.updateById(id, {
            webhookGoneAt: new Date(),
        });

        if (!updated) {
            throw new FormNotFoundException();
        }

        return updated;
    }

    /**
     * Retrieves an open form with its fields by slug for submission intake.
     * Throws FormNotFoundException (404) if unknown, draft or archived.
     * Throws FormClosedException (410) if closed.
     */
    async getOpenFormBySlug(slug: string): Promise<IFormWithFields> {
        const form = await this.formRepository.findOneBySlug(slug);
        if (
            !form ||
            form.archivedAt !== null ||
            form.status === EnumFormStatus.draft
        ) {
            throw new FormNotFoundException();
        }

        if (form.status === EnumFormStatus.closed) {
            throw new FormClosedException();
        }

        if (form.status !== EnumFormStatus.open) {
            throw new FormNotFoundException();
        }

        const fields = await this.formFieldRepository.findAllByFormId(form.id);
        return {
            ...form,
            fields,
        };
    }

    /**
     * Forms the scheduled pull reads: webhook linked, not gone, not archived.
     */
    async findFormsWithLinkedWebhooks(): Promise<IForm[]> {
        return this.formRepository.findFormsWithLinkedWebhooks();
    }

    /**
     * Retrieves the public form definition by its public slug.
     * Serves definition while open; throws FormClosedException (410) when closed,
     * or FormNotFoundException (404) if unknown, draft or archived.
     */
    async getPublicDefinition(slug: string): Promise<PublicFormDto> {
        const form = await this.getOpenFormBySlug(slug);
        const sortedFields = [...form.fields].sort(
            (a, b) => a.position - b.position,
        );
        // A team field offers the event's teams as they are now, not a fixed list.
        const teamNames = sortedFields.some(
            f => f.type === EnumFormFieldType.team,
        )
            ? await this.teamDomain.getJoinableNames(form.eventId)
            : null;

        return {
            id: form.id,
            name: form.name,
            description: form.description,
            slug: form.slug,
            fields: sortedFields.map(f => ({
                id: f.id,
                key: f.key,
                type: f.type,
                label: f.label,
                helpText: f.helpText,
                required: f.required,
                options:
                    f.type === EnumFormFieldType.team ? teamNames : f.options,
                settings: f.settings,
                position: f.position,
            })),
        };
    }
}
