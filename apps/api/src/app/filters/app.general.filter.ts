import { Catch, Logger } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { AppUnknownException } from '@app/exceptions/app.unknown.exception';
import type { IAppErrorResponse } from '@app/interfaces/app.interface';

/** Fallback for anything no other filter caught. */
@Catch()
export class AppGeneralFilter implements ExceptionFilter {
    private readonly logger = new Logger(AppGeneralFilter.name);

    catch(error: unknown, host: ArgumentsHost): void {
        this.logger.error(AppBaseException.describeForLog(error));
        const exception = new AppUnknownException(error);
        const body: IAppErrorResponse = {
            statusCode: exception.statusCode,
            statusCodeKey: exception.statusCodeKey,
            module: exception.module,
            message: exception.message,
        };
        host.switchToHttp()
            .getResponse<Response>()
            .status(exception.httpStatus)
            .json(body);
    }
}
