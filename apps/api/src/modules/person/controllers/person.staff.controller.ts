import { Controller, Get, HttpStatus, Post, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ApiSuccessResponse } from '@app/decorators/app.swagger.decorator';
import {
    Body,
    Param,
    Query,
} from '@common/request/decorators/request.decorator';
import type {
    IResponsePaginationReturn,
    IResponseReturn,
} from '@common/response/interfaces/response.interface';
import { DashboardEventPermissions } from '@modules/auth/constants/auth.constant';
import {
    CurrentDiscordId,
    RequireAnyPermission,
    RequirePermission,
} from '@modules/auth/decorators/auth.permission.decorator';
import { EventPeopleSummarySchema } from '@modules/person/dtos/person.event-people-summary.dto';
import type { EventPeopleSummaryDto } from '@modules/person/dtos/person.event-people-summary.dto';
import { EventPeopleSummaryRequestSchema } from '@modules/person/dtos/request/person.event-person.summary.request.dto';
import type { EventPeopleSummaryRequestDto } from '@modules/person/dtos/request/person.event-person.summary.request.dto';
import { EventPersonSchema } from '@modules/person/dtos/person.event-person.dto';
import type { EventPersonDto } from '@modules/person/dtos/person.event-person.dto';
import {
    PersonIdentityMismatchResolvedSchema,
    PersonIdentityMismatchSchema,
} from '@modules/person/dtos/person.identity-mismatch.dto';
import type {
    PersonIdentityMismatchDto,
    PersonIdentityMismatchResolvedDto,
} from '@modules/person/dtos/person.identity-mismatch.dto';
import { PersonIdentityMismatchGetRequestSchema } from '@modules/person/dtos/request/person.identity-mismatch.get.request.dto';
import type { PersonIdentityMismatchGetRequestDto } from '@modules/person/dtos/request/person.identity-mismatch.get.request.dto';
import { PersonIdentityMismatchListRequestSchema } from '@modules/person/dtos/request/person.identity-mismatch.list.request.dto';
import type { PersonIdentityMismatchListRequestDto } from '@modules/person/dtos/request/person.identity-mismatch.list.request.dto';
import { PersonTypeSchema } from '@modules/person/dtos/person.type.dto';
import type { PersonTypeDto } from '@modules/person/dtos/person.type.dto';
import { EventPersonAssignTeamRequestSchema } from '@modules/person/dtos/request/person.event-person.assign-team.request.dto';
import type { EventPersonAssignTeamRequestDto } from '@modules/person/dtos/request/person.event-person.assign-team.request.dto';
import { EventPersonGetRequestSchema } from '@modules/person/dtos/request/person.event-person.get.request.dto';
import type { EventPersonGetRequestDto } from '@modules/person/dtos/request/person.event-person.get.request.dto';
import { EventPersonListRequestSchema } from '@modules/person/dtos/request/person.event-person.list.request.dto';
import type { EventPersonListRequestDto } from '@modules/person/dtos/request/person.event-person.list.request.dto';
import { EventPersonUpdateRequestSchema } from '@modules/person/dtos/request/person.event-person.update.request.dto';
import type { EventPersonUpdateRequestDto } from '@modules/person/dtos/request/person.event-person.update.request.dto';
import { PersonTypeCreateRequestSchema } from '@modules/person/dtos/request/person.type.create.request.dto';
import type { PersonTypeCreateRequestDto } from '@modules/person/dtos/request/person.type.create.request.dto';
import { PersonTypeGetRequestSchema } from '@modules/person/dtos/request/person.type.get.request.dto';
import type { PersonTypeGetRequestDto } from '@modules/person/dtos/request/person.type.get.request.dto';
import { PersonTypeStaffListRequestSchema } from '@modules/person/dtos/request/person.type.staff-list.request.dto';
import type { PersonTypeStaffListRequestDto } from '@modules/person/dtos/request/person.type.staff-list.request.dto';
import { PersonTypeUpdateRequestSchema } from '@modules/person/dtos/request/person.type.update.request.dto';
import type { PersonTypeUpdateRequestDto } from '@modules/person/dtos/request/person.type.update.request.dto';
import { PersonHttpService } from '@modules/person/services/person.http.service';
import { PersonIdentityMismatchHttpService } from '@modules/person/services/person.identity-mismatch.http.service';
import { PersonTypeHttpService } from '@modules/person/services/person.type.http.service';

@Controller({ version: '1', path: '/person' })
@ApiTags('Persons')
export class PersonStaffController {
    constructor(
        private readonly personHttpService: PersonHttpService,
        private readonly personIdentityMismatchHttpService: PersonIdentityMismatchHttpService,
    ) {}

    @Get('/list')
    @ApiSuccessResponse(
        'List event persons',
        EventPersonSchema,
        200,
        'paginated',
    )
    @RequireAnyPermission([
        'events.create',
        'events.review',
        'events.responses.read',
    ])
    async listEventPersons(
        @Query({
            schema: EventPersonListRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        query: EventPersonListRequestDto,
    ): Promise<IResponsePaginationReturn<EventPersonDto>> {
        return this.personHttpService.getListOffsetByStaff(query);
    }

    @Get('/summary')
    @ApiSuccessResponse(
        "Headcount of an event's people",
        EventPeopleSummarySchema,
        200,
    )
    @RequireAnyPermission([
        'events.create',
        'events.review',
        'events.responses.read',
    ])
    async getEventPeopleSummary(
        @Query({
            schema: EventPeopleSummaryRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        query: EventPeopleSummaryRequestDto,
    ): Promise<IResponseReturn<EventPeopleSummaryDto>> {
        return this.personHttpService.getSummary(query);
    }

    @Get('/get/:eventPersonId')
    @ApiSuccessResponse('Get an event person', EventPersonSchema, 200)
    @RequireAnyPermission([
        'events.create',
        'events.review',
        'events.responses.read',
    ])
    async getEventPerson(
        @Param({
            schema: EventPersonGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: EventPersonGetRequestDto,
    ): Promise<IResponseReturn<EventPersonDto>> {
        return this.personHttpService.getOneById(params);
    }

    @Get('/mismatch/list')
    @ApiSuccessResponse(
        'List identity mismatches of an event',
        PersonIdentityMismatchSchema,
        200,
        'paginated',
    )
    @RequireAnyPermission([
        'events.create',
        'events.review',
        'events.responses.read',
    ])
    async listMismatches(
        @Query({
            schema: PersonIdentityMismatchListRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        query: PersonIdentityMismatchListRequestDto,
    ): Promise<IResponsePaginationReturn<PersonIdentityMismatchDto>> {
        return this.personIdentityMismatchHttpService.getListOffsetByStaff(
            query,
        );
    }

    @Put('/mismatch/resolve/:id')
    @ApiSuccessResponse(
        'Mark an identity mismatch resolved',
        PersonIdentityMismatchResolvedSchema,
        200,
    )
    @RequirePermission('events.create')
    async resolveMismatch(
        @Param({
            schema: PersonIdentityMismatchGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: PersonIdentityMismatchGetRequestDto,
        @CurrentDiscordId() discordId: string,
    ): Promise<IResponseReturn<PersonIdentityMismatchResolvedDto>> {
        return this.personIdentityMismatchHttpService.resolve(
            params,
            discordId,
        );
    }

    @Put('/mismatch/dismiss/:id')
    @ApiSuccessResponse(
        'Dismiss an identity mismatch: the two are different people',
        PersonIdentityMismatchResolvedSchema,
        200,
    )
    @RequirePermission('events.create')
    async dismissMismatch(
        @Param({
            schema: PersonIdentityMismatchGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: PersonIdentityMismatchGetRequestDto,
        @CurrentDiscordId() discordId: string,
    ): Promise<IResponseReturn<PersonIdentityMismatchResolvedDto>> {
        return this.personIdentityMismatchHttpService.dismiss(
            params,
            discordId,
        );
    }

    @Put('/update/:eventPersonId')
    @ApiSuccessResponse('Update an event person', EventPersonSchema, 200)
    @RequirePermission('events.create')
    async updateEventPerson(
        @Param({
            schema: EventPersonGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: EventPersonGetRequestDto,
        @Body({
            schema: EventPersonUpdateRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        body: EventPersonUpdateRequestDto,
    ): Promise<IResponseReturn<EventPersonDto>> {
        return this.personHttpService.updatePerson(params, body);
    }

    @Put('/assign-team/:eventPersonId')
    @ApiSuccessResponse(
        'Assign a team to an event person',
        EventPersonSchema,
        200,
    )
    @RequirePermission('events.create')
    async assignTeam(
        @Param({
            schema: EventPersonGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: EventPersonGetRequestDto,
        @Body({
            schema: EventPersonAssignTeamRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        body: EventPersonAssignTeamRequestDto,
    ): Promise<IResponseReturn<EventPersonDto>> {
        return this.personHttpService.assignTeam(params, body);
    }
}

// The person-type list keeps its own path (/person-type), as before the persons routes were added:
// the web's person-type screens call it there.
@Controller({ version: '1', path: '/person-type' })
@ApiTags('Person types')
export class PersonTypeStaffController {
    constructor(
        private readonly personTypeHttpService: PersonTypeHttpService,
    ) {}

    @Get('/list')
    @ApiSuccessResponse('List person types', PersonTypeSchema, 200, 'paginated')
    @RequireAnyPermission([...DashboardEventPermissions])
    async listPersonTypes(
        @Query({
            schema: PersonTypeStaffListRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        query: PersonTypeStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<PersonTypeDto>> {
        return this.personTypeHttpService.getListOffsetByStaff(query);
    }

    @Get('/get/:id')
    @ApiSuccessResponse('Get a person type by ID', PersonTypeSchema, 200)
    @RequireAnyPermission([...DashboardEventPermissions])
    async getPersonType(
        @Param({
            schema: PersonTypeGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: PersonTypeGetRequestDto,
    ): Promise<IResponseReturn<PersonTypeDto>> {
        return this.personTypeHttpService.getOneById(params);
    }

    @Post('/create')
    @ApiSuccessResponse('Create a person type', PersonTypeSchema, 201)
    @RequirePermission('events.create')
    async createPersonType(
        @Body({
            schema: PersonTypeCreateRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        body: PersonTypeCreateRequestDto,
    ): Promise<IResponseReturn<PersonTypeDto>> {
        return this.personTypeHttpService.create(body);
    }

    @Put('/update/:id')
    @ApiSuccessResponse('Update a person type', PersonTypeSchema, 200)
    @RequirePermission('events.create')
    async updatePersonType(
        @Param({
            schema: PersonTypeGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: PersonTypeGetRequestDto,
        @Body({
            schema: PersonTypeUpdateRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        body: PersonTypeUpdateRequestDto,
    ): Promise<IResponseReturn<PersonTypeDto>> {
        return this.personTypeHttpService.update(params, body);
    }

    @Post('/archive/:id')
    @ApiSuccessResponse('Archive a person type', PersonTypeSchema, 201)
    @RequirePermission('events.create')
    async archivePersonType(
        @Param({
            schema: PersonTypeGetRequestSchema,
            httpStatus: HttpStatus.BAD_REQUEST,
        })
        params: PersonTypeGetRequestDto,
    ): Promise<IResponseReturn<PersonTypeDto>> {
        return this.personTypeHttpService.archive(params);
    }
}
