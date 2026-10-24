import { Injectable } from '@nestjs/common';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { SubmissionCreateRequestDto } from '@modules/submission/dtos/request/submission.create.request.dto';
import { SubmissionNotFoundException } from '@modules/submission/exceptions/submission.not-found.exception';
import type { ISubmission } from '@modules/submission/interfaces/submission.interface';
import { SubmissionRepository } from '@modules/submission/repositories/submission.repository';

@Injectable()
export class SubmissionDomain {
    constructor(private readonly submissionRepository: SubmissionRepository) {}

    async getListOffsetByStaff(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<ISubmission>> {
        return this.submissionRepository.findWithPaginationOffsetByStaff(
            params,
        );
    }

    async getOneById(id: string): Promise<ISubmission> {
        const submission = await this.submissionRepository.findOneById(id);
        if (!submission) {
            throw new SubmissionNotFoundException();
        }

        return submission;
    }

    async create(dto: SubmissionCreateRequestDto): Promise<ISubmission> {
        return this.submissionRepository.create(dto);
    }
}
