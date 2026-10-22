import { Catch, HttpException } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { EnumAppStatusCodeError } from '@app/enums/app.status-code.enum';
import type { IAppErrorResponse } from '@app/interfaces/app.interface';

/** Maps framework errors (unknown route, throttling) to the error envelope. */
@Catch(HttpException)
export class AppHttpFilter implements ExceptionFilter {
    catch(exception: HttpException, host: ArgumentsHost): void {
        const body: IAppErrorResponse = {
            statusCode: EnumAppStatusCodeError.http,
            statusCodeKey: EnumAppStatusCodeError[EnumAppStatusCodeError.http],
            module: 'app',
            message: exception.message,
        };
        host.switchToHttp()
            .getResponse<Response>()
            .status(exception.getStatus())
            .json(body);
    }
}
