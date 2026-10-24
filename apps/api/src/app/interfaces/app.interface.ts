import type { HttpStatus } from '@nestjs/common';

export interface IAppBaseExceptionOptions {
    metadata?: Record<string, unknown>;
    rawError?: unknown;
}

export interface IAppErrorResponse {
    statusCode: number;
    statusCodeKey: string;
    module: string;
    message: string;
    metadata?: Record<string, unknown>;
    errors?: unknown[];
}

export interface IAppErrorPayload {
    httpStatus: HttpStatus;
    body: IAppErrorResponse;
}
