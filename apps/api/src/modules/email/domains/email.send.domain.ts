import { Inject, Injectable, Logger } from '@nestjs/common';
import type { EmailSendStatus, EmailTemplateKind } from '@hr-event/contracts';
import { AppUnknownException } from '@app/exceptions/app.unknown.exception';
import {
    EMAIL_SENDER_TOKEN,
    type IEmailAttachment,
    type IEmailSendOptions,
    type IEmailSender,
} from '@common/email/interfaces/email.interface';
import { DatabaseService } from '@common/database/services/database.service';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import { CheckinDomain } from '@modules/checkin/domains/checkin.domain';
import { EventDomain } from '@modules/event/domains/event.domain';
import {
    EmailSendBatchSize,
    EmailSendLockSeconds,
    EmailSendMaxAttempts,
    EmailTemplateQrPreviewValue,
} from '@modules/email/constants/email.constant';
import type { EmailDeliveryListRequestDto } from '@modules/email/dtos/request/email.delivery.list.request.dto';
import type { EmailResendFailedRequestDto } from '@modules/email/dtos/request/email.resend-failed.request.dto';
import type { EmailSendRequestDto } from '@modules/email/dtos/request/email.send.request.dto';
import { EmailNoRecipientsException } from '@modules/email/exceptions/email.no-recipients.exception';
import { EmailSendNotFoundException } from '@modules/email/exceptions/email.send.not-found.exception';
import { EmailSendNotFailedException } from '@modules/email/exceptions/email.send.not-failed.exception';
import { EmailSendTemplateMissingException } from '@modules/email/exceptions/email.send-template-missing.exception';
import { EmailTemplateNotFoundException } from '@modules/email/exceptions/email.template.not-found.exception';
import { EmailTemplateDomain } from '@modules/email/domains/email.template.domain';
import type {
    IEmailPreviewResult,
    IEmailQueueResult,
    IEmailRecipient,
    IEmailResendResult,
    IEmailSend,
    IEmailSendInsertData,
} from '@modules/email/interfaces/email.send.interface';
import type {
    IEmailTemplate,
    IEmailTemplateVariables,
} from '@modules/email/interfaces/email.template.interface';
import { EmailSendRepository } from '@modules/email/repositories/email.send.repository';
import { EmailSendUtil } from '@modules/email/utils/email.send.util';
import { formatEmailEventDate } from '@modules/email/utils/email.template.render.util';
import { PersonBuiltinTypeKey } from '@modules/person/constants/person.constant';
import { PersonDomain } from '@modules/person/domains/person.domain';
import { PersonTypeDomain } from '@modules/person/domains/person.type.domain';
import { TeamDomain } from '@modules/team/domains/team.domain';
import { WorkflowDomain } from '@modules/workflow/domains/workflow.domain';
import { WorkflowNotFoundException } from '@modules/workflow/exceptions/workflow.not-found.exception';

type IEmailRenderSubject = Pick<
    IEmailRecipient,
    'name' | 'typeName' | 'teamName'
>;

@Injectable()
export class EmailSendDomain {
    private readonly logger = new Logger(EmailSendDomain.name);

    constructor(
        private readonly emailSendRepository: EmailSendRepository,
        private readonly emailTemplateDomain: EmailTemplateDomain,
        private readonly emailSendUtil: EmailSendUtil,
        private readonly eventDomain: EventDomain,
        private readonly workflowDomain: WorkflowDomain,
        private readonly personDomain: PersonDomain,
        private readonly personTypeDomain: PersonTypeDomain,
        private readonly teamDomain: TeamDomain,
        private readonly checkinDomain: CheckinDomain,
        private readonly databaseService: DatabaseService,
        @Inject(EMAIL_SENDER_TOKEN)
        private readonly emailSender: IEmailSender,
    ) {}

    private async resolveScope(
        dto: Pick<EmailSendRequestDto, 'eventId' | 'workflowId'>,
    ): Promise<void> {
        await this.eventDomain.getOneById(dto.eventId);
        const workflow = await this.workflowDomain.getOneById(dto.workflowId);
        if (workflow.eventId !== dto.eventId) {
            throw new WorkflowNotFoundException();
        }
    }

    /** The event persons at a stage of the matching kind; staff never get waitlist or rejection. */
    private async listRecipients(
        dto: EmailSendRequestDto,
    ): Promise<{ recipients: IEmailRecipient[]; skippedStaff: number }> {
        await this.resolveScope(dto);
        const workflow = await this.workflowDomain.getOneById(dto.workflowId);
        const stageKind = this.emailSendUtil.stageKindOfEmailKind(dto.kind);
        const stageIds = workflow.stages
            .filter(stage => stage.kind === stageKind)
            .map(stage => stage.id);
        const details = await this.personDomain.getEventPersonsByStageIds(
            dto.eventId,
            stageIds,
        );
        const [typeNames, teamNames] = await Promise.all([
            this.typeNamesOf(details.map(detail => detail.typeId)),
            this.teamNamesOf(details.map(detail => detail.teamId)),
        ]);

        const recipients: IEmailRecipient[] = [];
        let skippedStaff = 0;
        for (const detail of details) {
            const typeName = typeNames.get(detail.typeId) ?? '';
            if (
                dto.kind !== 'accepted' &&
                typeName === PersonBuiltinTypeKey.staff
            ) {
                skippedStaff += 1;
                continue;
            }
            recipients.push({
                eventPersonId: detail.id,
                personId: detail.personId,
                email: detail.email,
                name: detail.name,
                typeId: detail.typeId,
                typeName,
                teamId: detail.teamId,
                teamName:
                    (detail.teamId ? teamNames.get(detail.teamId) : null) ??
                    null,
            });
        }

        return { recipients, skippedStaff };
    }

    private async typeNamesOf(typeIds: string[]): Promise<Map<string, string>> {
        const names = new Map<string, string>();
        for (const typeId of [...new Set(typeIds)]) {
            const personType = await this.personTypeDomain.getOneById(typeId);
            names.set(typeId, personType.name);
        }

        return names;
    }

    private async teamNamesOf(
        teamIds: Array<string | null>,
    ): Promise<Map<string, string>> {
        const names = new Map<string, string>();
        for (const teamId of [...new Set(teamIds)]) {
            if (!teamId) {
                continue;
            }
            const team = await this.teamDomain.getOneById(teamId);
            names.set(teamId, team.name);
        }

        return names;
    }

    private async resolveTemplateForType(
        eventId: string,
        typeId: string,
        kind: EmailTemplateKind,
    ): Promise<IEmailTemplate> {
        try {
            return await this.emailTemplateDomain.resolve(
                eventId,
                typeId,
                kind,
            );
        } catch (error) {
            if (error instanceof EmailTemplateNotFoundException) {
                throw new EmailSendTemplateMissingException();
            }
            throw error;
        }
    }

    /** Who still has to receive it: recipients without a queued send of this kind. */
    private async listEligible(dto: EmailSendRequestDto): Promise<{
        recipients: IEmailRecipient[];
        eligible: IEmailRecipient[];
        skippedStaff: number;
    }> {
        const { recipients, skippedStaff } = await this.listRecipients(dto);
        const existing =
            await this.emailSendRepository.findAllByEventIdAndKinds(
                dto.eventId,
                [dto.kind],
            );
        const queued = new Set(existing.map(send => send.eventPersonId));

        return {
            recipients,
            eligible: recipients.filter(
                recipient => !queued.has(recipient.eventPersonId),
            ),
            skippedStaff,
        };
    }

    private async templatesForTypes(
        dto: Pick<EmailSendRequestDto, 'eventId' | 'kind'>,
        typeIds: string[],
    ): Promise<Map<string, IEmailTemplate>> {
        const templates = new Map<string, IEmailTemplate>();
        for (const typeId of [...new Set(typeIds)]) {
            const template = await this.resolveTemplateForType(
                dto.eventId,
                typeId,
                dto.kind,
            );
            templates.set(typeId, template);
        }

        return templates;
    }

    private templateFor(
        typeId: string,
        templates: Map<string, IEmailTemplate>,
    ): IEmailTemplate {
        const template = templates.get(typeId);
        if (!template) {
            throw new AppUnknownException(
                new Error(`no resolved template for person type ${typeId}`),
            );
        }

        return template;
    }

    private variablesOf(
        subject: IEmailRenderSubject,
        event: { name: string; startsAt: Date; location: string },
        qrCode: string | null,
    ): IEmailTemplateVariables {
        return {
            name: subject.name,
            eventName: event.name,
            eventDate: formatEmailEventDate(event.startsAt),
            eventLocation: event.location,
            personType: subject.typeName,
            teamName: subject.teamName ?? '',
            qrCode: qrCode ?? EmailTemplateQrPreviewValue,
        };
    }

    private async deliverOne(send: IEmailSend, now: Date): Promise<void> {
        try {
            const options = await this.buildSendOptions(send);
            const result = await this.emailSender.send(options);
            if (!result.success) {
                await this.recordFailure(
                    send,
                    'The email provider refused the message',
                    now,
                );

                return;
            }
            await this.markSent(send, now);
        } catch (error) {
            const message =
                error instanceof Error
                    ? error.message
                    : 'Unknown email provider error';
            await this.recordFailure(send, message, now);
        }
    }

    private async markSent(send: IEmailSend, now: Date): Promise<void> {
        await this.emailSendRepository.updateById(send.id, {
            status: 'sent',
            sentAt: now,
            lockedUntil: null,
            lastError: null,
        });
    }

    private async recordFailure(
        send: IEmailSend,
        message: string,
        now: Date,
    ): Promise<void> {
        const failed = send.attempts >= EmailSendMaxAttempts;
        const nextAttemptAt = failed
            ? send.nextAttemptAt
            : new Date(
                  now.getTime() +
                      this.emailSendUtil.backoffSeconds(send.attempts) * 1000,
              );
        const status: EmailSendStatus = failed ? 'failed' : 'pending';
        const updated = await this.emailSendRepository.updateById(send.id, {
            status,
            nextAttemptAt,
            lockedUntil: null,
            lastError: message,
        });
        this.logger.warn(
            `Email send ${updated?.id ?? send.id} ended ${
                failed ? 'failed' : 'pending'
            } after ${send.attempts} attempt(s).`,
        );
    }

    private async buildSendOptions(
        send: IEmailSend,
    ): Promise<IEmailSendOptions> {
        const detail = await this.personDomain.getOneDetailById(
            send.eventPersonId,
        );
        // A review may have moved the person since the send was queued: never
        // send a stale kind, and never re-issue a QR the review revoked.
        const stage = await this.workflowDomain.getStageById(detail.stageId);
        if (
            stage?.kind !== this.emailSendUtil.stageKindOfEmailKind(send.kind)
        ) {
            throw new Error(
                `The person is no longer at the ${send.kind} stage`,
            );
        }
        const [personType, team, event] = await Promise.all([
            this.personTypeDomain.getOneById(detail.typeId),
            detail.teamId
                ? this.teamDomain.getOneById(detail.teamId)
                : Promise.resolve(null),
            this.eventDomain.getOneById(send.eventId),
        ]);
        const template = await this.loadTemplateForSend(send, detail.typeId);
        if (!template) {
            throw new EmailSendTemplateMissingException();
        }
        let token: string | null = null;
        if (send.kind === 'accepted') {
            const issued = await this.checkinDomain.issue(send.eventPersonId);
            token = issued.token;
        }
        const rendered = this.emailTemplateDomain.render(
            template,
            this.variablesOf(
                {
                    name: send.recipientName,
                    typeName: personType.name,
                    teamName: team?.name ?? null,
                },
                event,
                token ? EmailTemplateQrPreviewValue : null,
            ),
        );
        let attachments: IEmailAttachment[] | undefined;
        if (token) {
            const attachment = await this.qrAttachmentOf(token);
            attachments = [attachment];
        }

        return {
            to: send.recipientEmail,
            subject: rendered.subject,
            html:
                send.kind === 'accepted'
                    ? this.emailSendUtil.insertQrImage(rendered.body)
                    : rendered.body,
            attachments,
        };
    }

    /** The queued template, or the best current match when it was deleted meanwhile. */
    private async loadTemplateForSend(
        send: IEmailSend,
        typeId: string,
    ): Promise<IEmailTemplate | null> {
        try {
            return await this.emailTemplateDomain.getOneById(send.templateId);
        } catch (error) {
            if (!(error instanceof EmailTemplateNotFoundException)) {
                throw error;
            }
        }

        try {
            return await this.emailTemplateDomain.resolve(
                send.eventId,
                typeId,
                send.kind,
            );
        } catch (error) {
            if (error instanceof EmailTemplateNotFoundException) {
                return null;
            }
            throw error;
        }
    }

    private async qrAttachmentOf(token: string): Promise<IEmailAttachment> {
        const dataUrl = await this.checkinDomain.renderQr(token);

        return this.emailSendUtil.qrAttachment(dataUrl);
    }

    async getPreview(dto: EmailSendRequestDto): Promise<IEmailPreviewResult> {
        const { eligible } = await this.listEligible(dto);
        const sample = eligible[0];
        if (!sample) {
            throw new EmailNoRecipientsException();
        }
        const templates = await this.templatesForTypes(
            dto,
            eligible.map(recipient => recipient.typeId),
        );
        const event = await this.eventDomain.getOneById(dto.eventId);
        const template = this.templateFor(sample.typeId, templates);
        const variables = this.variablesOf(sample, event, null);
        const rendered = this.emailTemplateDomain.render(template, variables);

        return {
            eligibleCount: eligible.length,
            sampleSubject: rendered.subject,
            sampleHtml: rendered.body,
        };
    }

    async queueSend(
        dto: EmailSendRequestDto,
        createdBy: string,
    ): Promise<IEmailQueueResult> {
        const { recipients, eligible, skippedStaff } =
            await this.listEligible(dto);
        if (recipients.length === 0) {
            throw new EmailNoRecipientsException();
        }
        if (eligible.length === 0) {
            return {
                queued: 0,
                alreadySent: recipients.length,
                skippedStaff,
            };
        }

        const templates = await this.templatesForTypes(
            dto,
            eligible.map(recipient => recipient.typeId),
        );
        const now = new Date();
        const inserts: IEmailSendInsertData[] = eligible.map(recipient => {
            const template = this.templateFor(recipient.typeId, templates);

            return {
                eventId: dto.eventId,
                eventPersonId: recipient.eventPersonId,
                kind: dto.kind,
                templateId: template.id,
                recipientEmail: recipient.email,
                recipientName: recipient.name,
                idempotencyKey: this.emailSendUtil.idempotencyKey(
                    recipient.eventPersonId,
                    dto.kind,
                ),
                status: 'pending',
                attempts: 0,
                nextAttemptAt: now,
                createdBy,
            };
        });
        const queued = await this.databaseService.withTransaction(tx =>
            this.emailSendRepository.createManyInTx(tx, inserts),
        );

        return {
            queued: queued.length,
            alreadySent: recipients.length - queued.length,
            skippedStaff,
        };
    }

    async getListOffsetByStaff(
        params: IPaginationOffsetParams,
        filters: Pick<
            EmailDeliveryListRequestDto,
            'eventId' | 'status' | 'kind'
        >,
    ): Promise<IResponsePaginationReturn<IEmailSend>> {
        return this.emailSendRepository.findWithPaginationOffsetByStaff(
            params,
            filters,
        );
    }

    async resendOne(id: string): Promise<IEmailSend> {
        const send = await this.emailSendRepository.findOneById(id);
        if (!send) {
            throw new EmailSendNotFoundException();
        }
        if (send.status !== 'failed') {
            throw new EmailSendNotFailedException();
        }
        const resetAt = new Date();
        const reset = await this.emailSendRepository.updateById(id, {
            status: 'pending',
            attempts: 0,
            nextAttemptAt: resetAt,
            lockedUntil: null,
            lastError: null,
        });
        if (!reset) {
            throw new EmailSendNotFoundException();
        }

        return reset;
    }

    async resendFailed(
        dto: EmailResendFailedRequestDto,
    ): Promise<IEmailResendResult> {
        await this.eventDomain.getOneById(dto.eventId);
        const resetAt = new Date();
        const reset =
            await this.emailSendRepository.resetFailedByEventIdAndKind(
                dto.eventId,
                dto.kind,
                resetAt,
            );
        const all = await this.emailSendRepository.findAllByEventIdAndKinds(
            dto.eventId,
            [dto.kind],
        );

        return { resent: reset.length, skipped: all.length - reset.length };
    }

    /** One worker tick: claims a due batch and delivers it row by row. */
    async processDueBatch(): Promise<number> {
        const now = new Date();
        const lockedUntil = new Date(
            now.getTime() + EmailSendLockSeconds * 1000,
        );
        const claimed = await this.databaseService.withTransaction(tx =>
            this.emailSendRepository.claimDueForSendInTx(
                tx,
                EmailSendBatchSize,
                now,
                lockedUntil,
            ),
        );
        for (const send of claimed) {
            await this.deliverOne(send, now);
        }
        if (claimed.length > 0) {
            this.logger.log(`Delivered a batch of ${claimed.length} sends.`);
        }

        return claimed.length;
    }
}
