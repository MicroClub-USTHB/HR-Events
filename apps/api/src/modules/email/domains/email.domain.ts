import { Injectable } from '@nestjs/common';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { EmailCreateRequestDto } from '@modules/email/dtos/request/email.create.request.dto';
import { EmailNotFoundException } from '@modules/email/exceptions/email.not-found.exception';
import type { IEmail } from '@modules/email/interfaces/email.interface';
import { EmailRepository } from '@modules/email/repositories/email.repository';

@Injectable()
export class EmailDomain {
    constructor(private readonly emailRepository: EmailRepository) {}

    async getListOffsetByStaff(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<IEmail>> {
        return this.emailRepository.findWithPaginationOffsetByStaff(params);
    }

    async getOneById(id: string): Promise<IEmail> {
        const email = await this.emailRepository.findOneById(id);
        if (!email) {
            throw new EmailNotFoundException();
        }

        return email;
    }

    async create(dto: EmailCreateRequestDto): Promise<IEmail> {
        return this.emailRepository.create(dto);
    }
}
