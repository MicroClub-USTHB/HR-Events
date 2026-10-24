import { Injectable } from '@nestjs/common';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { FormCreateRequestDto } from '@modules/form/dtos/request/form.create.request.dto';
import { FormNotFoundException } from '@modules/form/exceptions/form.not-found.exception';
import type { IForm } from '@modules/form/interfaces/form.interface';
import { FormRepository } from '@modules/form/repositories/form.repository';

@Injectable()
export class FormDomain {
    constructor(private readonly formRepository: FormRepository) {}

    async getListOffsetByStaff(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<IForm>> {
        return this.formRepository.findWithPaginationOffsetByStaff(params);
    }

    async getOneById(id: string): Promise<IForm> {
        const form = await this.formRepository.findOneById(id);
        if (!form) {
            throw new FormNotFoundException();
        }

        return form;
    }

    async create(dto: FormCreateRequestDto): Promise<IForm> {
        return this.formRepository.create(dto);
    }
}
