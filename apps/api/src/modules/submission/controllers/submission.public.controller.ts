import { Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AppPublic } from '@app/decorators/app.decorator';
import { ApiSuccessResponse } from '@app/decorators/app.swagger.decorator';
import { Body, Param } from '@common/request/decorators/request.decorator';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import {
    SubmissionSubmitBodySchema,
    SubmissionSubmitParamSchema,
} from '@modules/submission/dtos/request/submission.submit.request.dto';
import type {
    SubmissionSubmitBodyDto,
    SubmissionSubmitParamDto,
} from '@modules/submission/dtos/request/submission.submit.request.dto';
import { SubmitAnswersResponseSchema } from '@modules/submission/dtos/submission.submit-response.dto';
import type { SubmitAnswersResponseDto } from '@modules/submission/dtos/submission.submit-response.dto';
import { SubmissionHttpService } from '@modules/submission/services/submission.http.service';

@Controller({ version: '1', path: '/submission' })
@ApiTags('Public Submissions')
// Per IP and form. High enough for a campus NAT rush, low enough to cap a flood.
@Throttle({ public: { limit: 60, ttl: 60000 } })
export class SubmissionPublicController {
    constructor(
        private readonly submissionHttpService: SubmissionHttpService,
    ) {}

    @Post('/submit/:slug')
    @HttpCode(HttpStatus.ACCEPTED)
    @ApiSuccessResponse(
        'Submit answers to public registration form',
        SubmitAnswersResponseSchema,
        202,
    )
    @AppPublic({ reason: 'Public form registration submission' })
    async submitAnswers(
        @Param({ schema: SubmissionSubmitParamSchema })
        param: SubmissionSubmitParamDto,
        @Body({ schema: SubmissionSubmitBodySchema })
        body: SubmissionSubmitBodyDto,
    ): Promise<IResponseReturn<SubmitAnswersResponseDto>> {
        return this.submissionHttpService.submitAnswers(param, body);
    }
}
