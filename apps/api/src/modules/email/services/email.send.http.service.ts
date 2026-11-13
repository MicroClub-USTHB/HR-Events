import { Injectable } from '@nestjs/common';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type {
    IResponsePaginationReturn,
    IResponseReturn,
} from '@common/response/interfaces/response.interface';
import type {
    EmailDeliveryDto,
    EmailPreviewResultDto,
    EmailResendResultDto,
    EmailSendResultDto,
} from '@modules/email/dtos/email.send.dto';
import type { EmailDeliveryListRequestDto } from '@modules/email/dtos/request/email.delivery.list.request.dto';
import type { EmailResendFailedRequestDto } from '@modules/email/dtos/request/email.resend-failed.request.dto';
import type { EmailSendRequestDto } from '@modules/email/dtos/request/email.send.request.dto';
import { EmailSendDomain } from '@modules/email/domains/email.send.domain';
import { EmailSendUtil } from '@modules/email/utils/email.send.util';

@Injectable()
export class EmailSendHttpService {
    constructor(
        private readonly emailSendDomain: EmailSendDomain,
        private readonly emailSendUtil: EmailSendUtil,
        private readonly paginationService: PaginationService,
    ) {}

    async getPreview(
        dto: EmailSendRequestDto,
    ): Promise<IResponseReturn<EmailPreviewResultDto>> {
        const preview = await this.emailSendDomain.getPreview(dto);

        return { data: preview };
    }

    async queueSend(
        dto: EmailSendRequestDto,
        createdBy: string,
    ): Promise<IResponseReturn<EmailSendResultDto>> {
        const result = await this.emailSendDomain.queueSend(dto, createdBy);

        return { data: result };
    }

    async getListOffsetByStaff(
        query: EmailDeliveryListRequestDto,
    ): Promise<IResponsePaginationReturn<EmailDeliveryDto>> {
        const params = this.paginationService.offset(query);
        const { data, ...others } =
            await this.emailSendDomain.getListOffsetByStaff(params, {
                eventId: query.eventId,
                status: query.status,
                kind: query.kind,
            });

        return {
            data: data.map(send => this.emailSendUtil.mapDto(send)),
            ...others,
        };
    }

    async resendOne({
        id,
    }: {
        id: string;
    }): Promise<IResponseReturn<EmailDeliveryDto>> {
        const send = await this.emailSendDomain.resendOne(id);

        return { data: this.emailSendUtil.mapDto(send) };
    }

    async resendFailed(
        dto: EmailResendFailedRequestDto,
    ): Promise<IResponseReturn<EmailResendResultDto>> {
        const result = await this.emailSendDomain.resendFailed(dto);

        return { data: result };
    }
}
