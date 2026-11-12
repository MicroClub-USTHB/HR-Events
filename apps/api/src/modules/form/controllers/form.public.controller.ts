import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AppPublic } from '@app/decorators/app.decorator';
import { ApiSuccessResponse } from '@app/decorators/app.swagger.decorator';
import { Param } from '@common/request/decorators/request.decorator';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { PublicFormSchema } from '@modules/form/dtos/form.public.dto';
import type { PublicFormDto } from '@modules/form/dtos/form.public.dto';
import { FormPublicGetRequestSchema } from '@modules/form/dtos/request/form.public-get.request.dto';
import type { FormPublicGetRequestDto } from '@modules/form/dtos/request/form.public-get.request.dto';
import { FormHttpService } from '@modules/form/services/form.http.service';

@Controller({ version: '1', path: '/form' })
@ApiTags('Public Forms')
@Throttle({ default: { limit: 60, ttl: 60000 } })
export class FormPublicController {
    constructor(private readonly formHttpService: FormHttpService) {}

    @Get('/get/:slug')
    @ApiSuccessResponse(
        'Get public form definition by slug',
        PublicFormSchema,
        200,
    )
    @AppPublic({ reason: 'Public form definition for participants' })
    async getPublicDefinition(
        @Param({ schema: FormPublicGetRequestSchema })
        param: FormPublicGetRequestDto,
    ): Promise<IResponseReturn<PublicFormDto>> {
        return this.formHttpService.getPublicDefinition(param);
    }
}
