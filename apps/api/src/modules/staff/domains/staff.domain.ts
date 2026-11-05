import { Injectable } from '@nestjs/common';
import { DatabaseUtil } from '@common/database/utils/database.util';
import { AppUnknownException } from '@app/exceptions/app.unknown.exception';
import { McidResponseException } from '@common/mcid/exceptions/mcid.response.exception';
import { McidMemberService } from '@common/mcid/services/mcid.member.service';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import { EventDomain } from '@modules/event/domains/event.domain';
import { EventArchivedException } from '@modules/event/exceptions/event.archived.exception';
import type { StaffCreateRequestDto } from '@modules/staff/dtos/request/staff.create.request.dto';
import type { StaffUpdateRequestDto } from '@modules/staff/dtos/request/staff.update.request.dto';
import { StaffAlreadyOnStaffException } from '@modules/staff/exceptions/staff.already-on-staff.exception';
import { StaffArchivedException } from '@modules/staff/exceptions/staff.archived.exception';
import { StaffMemberRequiredException } from '@modules/staff/exceptions/staff.member-required.exception';
import { StaffNotFoundException } from '@modules/staff/exceptions/staff.not-found.exception';
import type { IStaff } from '@modules/staff/interfaces/staff.interface';
import type { IStaffListOptions } from '@modules/staff/interfaces/staff.repository.interface';
import { StaffRepository } from '@modules/staff/repositories/staff.repository';

@Injectable()
export class StaffDomain {
    constructor(
        private readonly staffRepository: StaffRepository,
        private readonly eventDomain: EventDomain,
        private readonly mcidMemberService: McidMemberService,
        private readonly databaseUtil: DatabaseUtil,
    ) {}

    // Fails closed: an MCID outage (503) or any other error propagates and nothing is stored.
    private async assertClubMember(discordId: string): Promise<void> {
        try {
            const member = await this.mcidMemberService.getMember(discordId);
            if (!member.isClubMember) {
                throw new StaffMemberRequiredException();
            }
        } catch (error) {
            if (
                error instanceof McidResponseException &&
                error.responseStatus === 404
            ) {
                throw new StaffMemberRequiredException();
            }
            throw error;
        }
    }

    async getListOffsetByStaff(
        params: IPaginationOffsetParams,
        options: IStaffListOptions,
    ): Promise<IResponsePaginationReturn<IStaff>> {
        return this.staffRepository.findWithPaginationOffsetByStaff(
            params,
            options,
        );
    }

    async getOneById(id: string): Promise<IStaff> {
        const staff = await this.staffRepository.findOneById(id);
        if (!staff) {
            throw new StaffNotFoundException();
        }

        return staff;
    }

    async create(dto: StaffCreateRequestDto): Promise<IStaff> {
        const event = await this.eventDomain.getOneById(dto.eventId);
        if (event.archivedAt) {
            throw new EventArchivedException();
        }
        await this.assertClubMember(dto.discordId);
        try {
            return await this.staffRepository.create(dto);
        } catch (error) {
            if (this.databaseUtil.isUniqueViolation(error)) {
                throw new StaffAlreadyOnStaffException();
            }
            throw new AppUnknownException(error);
        }
    }

    async update(id: string, dto: StaffUpdateRequestDto): Promise<IStaff> {
        const staff = await this.getOneById(id);
        if (staff.archivedAt) {
            throw new StaffArchivedException();
        }
        const event = await this.eventDomain.getOneById(staff.eventId);
        if (event.archivedAt) {
            throw new EventArchivedException();
        }
        const updated = await this.staffRepository.updateById(id, {
            department: dto.department,
        });
        if (!updated) {
            throw new StaffArchivedException();
        }

        return updated;
    }

    async archive(id: string): Promise<IStaff> {
        const staff = await this.getOneById(id);
        if (staff.archivedAt) {
            throw new StaffArchivedException();
        }
        const archived = await this.staffRepository.archiveById(id);
        if (!archived) {
            throw new StaffArchivedException();
        }

        return archived;
    }
}
