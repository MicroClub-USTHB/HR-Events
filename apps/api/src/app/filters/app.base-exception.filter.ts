import { Catch, Logger } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { describeErrorForLog } from '@common/log/utils/log.error.util';
import type { IAppErrorResponse } from '@app/interfaces/app.interface';

/** Maps every typed application error to the error envelope. */
@Catch(AppBaseException)
export class AppBaseExceptionFilter implements ExceptionFilter {
    private readonly logger = new Logger(AppBaseExceptionFilter.name);

    catch(exception: AppBaseException, host: ArgumentsHost): void {
        if (exception.httpStatus >= 500) {
            this.logger.error(
                exception.rawError === undefined
                    ? exception.message
                    : `${exception.message}: ${describeErrorForLog(exception.rawError)}`,
            );
        }
        const body: IAppErrorResponse = {
            statusCode: exception.statusCode,
            statusCodeKey: exception.statusCodeKey,
            module: exception.module,
            message: exception.message,
            metadata: exception.metadata,
        };
        host.switchToHttp()
            .getResponse<Response>()
            .status(exception.httpStatus)
            .json(body);
    }
}
