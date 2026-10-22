import { Catch } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { RequestValidationException } from '@common/request/exceptions/request.validation.exception';
import type { IAppErrorResponse } from '@app/interfaces/app.interface';

/** Adds the per-field errors to the error envelope of a failed request validation. */
@Catch(RequestValidationException)
export class AppValidationFilter implements ExceptionFilter {
    catch(exception: RequestValidationException, host: ArgumentsHost): void {
        const body: IAppErrorResponse = {
            statusCode: exception.statusCode,
            statusCodeKey: exception.statusCodeKey,
            module: exception.module,
            message: exception.message,
            errors: exception.errors,
        };
        host.switchToHttp()
            .getResponse<Response>()
            .status(exception.httpStatus)
            .json(body);
    }
}
