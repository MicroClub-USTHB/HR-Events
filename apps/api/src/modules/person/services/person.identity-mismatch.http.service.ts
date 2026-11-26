import { Injectable } from '@nestjs/common';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type {
    IResponsePaginationReturn,
    IResponseReturn,
} from '@common/response/interfaces/response.interface';
import { PersonIdentityMismatchDomain } from '@modules/person/domains/person.identity-mismatch.domain';
import type {
    PersonIdentityMismatchDto,
    PersonIdentityMismatchResolvedDto,
} from '@modules/person/dtos/person.identity-mismatch.dto';
import type { PersonIdentityMismatchGetRequestDto } from '@modules/person/dtos/request/person.identity-mismatch.get.request.dto';
import type { PersonIdentityMismatchListRequestDto } from '@modules/person/dtos/request/person.identity-mismatch.list.request.dto';
import { PersonUtil } from '@modules/person/utils/person.util';

@Injectable()
export class PersonIdentityMismatchHttpService {
    constructor(
        private readonly personIdentityMismatchDomain: PersonIdentityMismatchDomain,
        private readonly personUtil: PersonUtil,
        private readonly paginationService: PaginationService,
    ) {}

    async getListOffsetByStaff(
        query: PersonIdentityMismatchListRequestDto,
    ): Promise<IResponsePaginationReturn<PersonIdentityMismatchDto>> {
        const params = this.paginationService.offset(query);
        const { data, ...others } =
            await this.personIdentityMismatchDomain.getListOffsetByStaff(
                params,
                {
                    eventId: query.eventId,
                    resolved: query.resolved,
                },
            );

        return {
            data: data.map(item => this.personUtil.mapMismatch(item)),
            ...others,
        };
    }

    async resolve(
        { id }: PersonIdentityMismatchGetRequestDto,
        resolvedBy: string,
    ): Promise<IResponseReturn<PersonIdentityMismatchResolvedDto>> {
        const mismatch = await this.personIdentityMismatchDomain.resolve(
            id,
            resolvedBy,
        );

        return { data: this.personUtil.mapResolvedMismatch(mismatch) };
    }

    async dismiss(
        { id }: PersonIdentityMismatchGetRequestDto,
        resolvedBy: string,
    ): Promise<IResponseReturn<PersonIdentityMismatchResolvedDto>> {
        const mismatch = await this.personIdentityMismatchDomain.resolve(
            id,
            resolvedBy,
            true,
        );

        return { data: this.personUtil.mapResolvedMismatch(mismatch) };
    }
}
