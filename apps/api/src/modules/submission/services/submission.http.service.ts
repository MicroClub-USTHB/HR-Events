import { Injectable } from '@nestjs/common';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type {
    IResponsePaginationReturn,
    IResponseReturn,
} from '@common/response/interfaces/response.interface';
import { SubmissionDomain } from '@modules/submission/domains/submission.domain';
import type { SubmissionCreateRequestDto } from '@modules/submission/dtos/request/submission.create.request.dto';
import type { SubmissionGetRequestDto } from '@modules/submission/dtos/request/submission.get.request.dto';
import type { SubmissionImportCsvParamDto } from '@modules/submission/dtos/request/submission.import-csv.request.dto';
import type { SubmissionPullParamDto } from '@modules/submission/dtos/request/submission.pull.request.dto';
import type { SubmissionStaffListRequestDto } from '@modules/submission/dtos/request/submission.staff-list.request.dto';
import type { SubmissionStatusParamDto } from '@modules/submission/dtos/request/submission.status.request.dto';
import type {
    SubmissionSubmitBodyDto,
    SubmissionSubmitParamDto,
} from '@modules/submission/dtos/request/submission.submit.request.dto';
import type { SubmissionDetailDto } from '@modules/submission/dtos/submission.detail.dto';
import type { SubmissionDto } from '@modules/submission/dtos/submission.dto';
import type { SubmissionListItemDto } from '@modules/submission/dtos/submission.list-item.dto';
import type { SubmissionPullResponseDto } from '@modules/submission/dtos/submission.pull-response.dto';
import type { SubmissionStatusDto } from '@modules/submission/dtos/submission.status.dto';
import type { SubmitAnswersResponseDto } from '@modules/submission/dtos/submission.submit-response.dto';
import { SubmissionUtil } from '@modules/submission/utils/submission.util';

@Injectable()
export class SubmissionHttpService {
    constructor(
        private readonly submissionDomain: SubmissionDomain,
        private readonly submissionUtil: SubmissionUtil,
        private readonly paginationService: PaginationService,
    ) {}

    async getListOffsetByStaff(
        query: SubmissionStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<SubmissionListItemDto>> {
        const params = this.paginationService.offset(query);
        const { data, ...others } = await this.submissionDomain.listSubmissions(
            params,
            query,
        );
        const items = data.map(item =>
            this.submissionUtil.mapListItemDto(item),
        );

        return { data: items, ...others };
    }

    async getOneById({
        id,
    }: SubmissionGetRequestDto): Promise<IResponseReturn<SubmissionDetailDto>> {
        const detail = await this.submissionDomain.getSubmissionDetail(id);
        const data = this.submissionUtil.mapDetailDto(detail);

        return { data };
    }

    async create(
        dto: SubmissionCreateRequestDto,
    ): Promise<IResponseReturn<SubmissionDto>> {
        const submission = await this.submissionDomain.create(dto);
        const data = this.submissionUtil.mapDto(submission);

        return { data };
    }

    async submitAnswers(
        { slug }: SubmissionSubmitParamDto,
        { answers }: SubmissionSubmitBodyDto,
    ): Promise<IResponseReturn<SubmitAnswersResponseDto>> {
        const data = await this.submissionDomain.submitAnswers(slug, answers);
        return { data };
    }

    async getStatusByFormId({
        formId,
    }: SubmissionStatusParamDto): Promise<
        IResponseReturn<SubmissionStatusDto>
    > {
        const data = await this.submissionDomain.getStatusByFormId(formId);
        return { data };
    }

    async pullSubmissions({
        formId,
    }: SubmissionPullParamDto): Promise<
        IResponseReturn<SubmissionPullResponseDto>
    > {
        const result = await this.submissionDomain.pullSubmissions(formId);
        return { data: this.submissionUtil.mapPullDto(result) };
    }

    async importCsv(
        { formId }: SubmissionImportCsvParamDto,
        fileBuffer?: Buffer,
        csvBody?: string,
    ): Promise<IResponseReturn<SubmissionPullResponseDto>> {
        const result = await this.submissionDomain.importCsv(
            formId,
            fileBuffer,
            csvBody,
        );
        return { data: this.submissionUtil.mapPullDto(result) };
    }
}
