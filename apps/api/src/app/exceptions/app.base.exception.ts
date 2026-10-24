import type { HttpStatus } from '@nestjs/common';
import type { IAppBaseExceptionOptions } from '@app/interfaces/app.interface';

/**
 * Base of every typed application error. Subclasses fix module, status code and HTTP status.
 * @public
 */
export abstract class AppBaseException extends Error {
    abstract readonly module: string;
    abstract readonly statusCode: number;
    abstract readonly statusCodeKey: string;
    abstract readonly httpStatus: HttpStatus;

    readonly metadata?: Record<string, unknown>;
    readonly rawError?: unknown;

    constructor(message: string, options?: IAppBaseExceptionOptions) {
        super(message);
        this.name = new.target.name;
        this.metadata = options?.metadata;
        this.rawError = options?.rawError;
    }
}
