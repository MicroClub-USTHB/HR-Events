import { Injectable, Logger } from '@nestjs/common';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import { PersonIdentityMismatchAlreadyResolvedException } from '@modules/person/exceptions/person.identity-mismatch.already-resolved.exception';
import { PersonIdentityMismatchNotFoundException } from '@modules/person/exceptions/person.identity-mismatch.not-found.exception';
import type {
    IMismatchListOptions,
    IPersonIdentityMismatch,
    IPersonIdentityMismatchDetail,
    IRecordMismatchInput,
} from '@modules/person/interfaces/person.identity-mismatch.interface';
import { PersonIdentityMismatchRepository } from '@modules/person/repositories/person.identity-mismatch.repository';

@Injectable()
export class PersonIdentityMismatchDomain {
    private readonly logger = new Logger(PersonIdentityMismatchDomain.name);

    constructor(
        private readonly personIdentityMismatchRepository: PersonIdentityMismatchRepository,
    ) {}

    // Never throws: recording a mismatch must not make the person match fail. Ids only in the log.
    async record(input: IRecordMismatchInput): Promise<void> {
        try {
            await this.personIdentityMismatchRepository.record(input);
        } catch {
            this.logger.error(
                `could not record the identity mismatch of persons ${input.keptPersonId} and ${input.otherPersonId}`,
            );
        }
    }

    async getListOffsetByStaff(
        params: IPaginationOffsetParams,
        options: IMismatchListOptions,
    ): Promise<IResponsePaginationReturn<IPersonIdentityMismatchDetail>> {
        return this.personIdentityMismatchRepository.findWithPaginationOffsetByStaff(
            params,
            options,
        );
    }

    // dismissed: HR decided the two are different people, so the pair is never recorded again.
    async resolve(
        id: string,
        resolvedBy: string,
        dismissed = false,
    ): Promise<IPersonIdentityMismatch> {
        const resolved =
            await this.personIdentityMismatchRepository.resolveById(
                id,
                resolvedBy,
                dismissed,
            );
        if (resolved) {
            return resolved;
        }

        const existing =
            await this.personIdentityMismatchRepository.findOneById(id);
        if (!existing) {
            throw new PersonIdentityMismatchNotFoundException();
        }

        throw new PersonIdentityMismatchAlreadyResolvedException();
    }
}
