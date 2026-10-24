import { Injectable } from '@nestjs/common';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type {
    IResponsePaginationReturn,
    IResponseReturn,
} from '@common/response/interfaces/response.interface';
import { EmailDomain } from '@modules/email/domains/email.domain';
import type { EmailDto } from '@modules/email/dtos/email.dto';
import type { EmailCreateRequestDto } from '@modules/email/dtos/request/email.create.request.dto';
import type { EmailGetRequestDto } from '@modules/email/dtos/request/email.get.request.dto';
import type { EmailStaffListRequestDto } from '@modules/email/dtos/request/email.staff-list.request.dto';
import { EmailUtil } from '@modules/email/utils/email.util';

@Injectable()
export class EmailHttpService {
    constructor(
        private readonly emailDomain: EmailDomain,
        private readonly emailUtil: EmailUtil,
        private readonly paginationService: PaginationService,
    ) {}

    async getListOffsetByStaff(
        query: EmailStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<EmailDto>> {
        const params = this.paginationService.offset(query);
        const { data, ...others } =
            await this.emailDomain.getListOffsetByStaff(params);
        const items = data.map(email => this.emailUtil.mapDto(email));

        return { data: items, ...others };
    }

    async getOneById({
        id,
    }: EmailGetRequestDto): Promise<IResponseReturn<EmailDto>> {
        const email = await this.emailDomain.getOneById(id);
        const data = this.emailUtil.mapDto(email);

        return { data };
    }

    async create(
        dto: EmailCreateRequestDto,
    ): Promise<IResponseReturn<EmailDto>> {
        const email = await this.emailDomain.create(dto);
        const data = this.emailUtil.mapDto(email);

        return { data };
    }
}
