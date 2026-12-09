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

    /** An error as it may be logged: its class, Postgres code and constraint, and stack frames, never its message (driver messages carry query parameters). */
    static describeForLog(error: unknown): string {
        if (!(error instanceof Error)) {
            return typeof error;
        }
        const driverError = 'code' in error ? error : error.cause;
        const pgFields =
            typeof driverError === 'object' && driverError !== null
                ? [
                      'code' in driverError ? driverError.code : undefined,
                      'constraint' in driverError
                          ? driverError.constraint
                          : undefined,
                  ].filter(value => typeof value === 'string')
                : [];
        const frames = (error.stack ?? '')
            .split('\n')
            .filter(line => line.trimStart().startsWith('at '));
        const name = error.constructor.name;

        return [
            pgFields.length > 0 ? `${name} (${pgFields.join(' ')})` : name,
            ...frames,
        ].join('\n');
    }
}
