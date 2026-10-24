import { Injectable } from '@nestjs/common';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { CheckinCreateRequestDto } from '@modules/checkin/dtos/request/checkin.create.request.dto';
import { CheckinNotFoundException } from '@modules/checkin/exceptions/checkin.not-found.exception';
import type { ICheckin } from '@modules/checkin/interfaces/checkin.interface';
import { CheckinRepository } from '@modules/checkin/repositories/checkin.repository';

@Injectable()
export class CheckinDomain {
    constructor(private readonly checkinRepository: CheckinRepository) {}

    async getListOffsetByStaff(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<ICheckin>> {
        return this.checkinRepository.findWithPaginationOffsetByStaff(params);
    }

    async getOneById(id: string): Promise<ICheckin> {
        const checkin = await this.checkinRepository.findOneById(id);
        if (!checkin) {
            throw new CheckinNotFoundException();
        }

        return checkin;
    }

    async create(dto: CheckinCreateRequestDto): Promise<ICheckin> {
        return this.checkinRepository.create(dto);
    }
}
