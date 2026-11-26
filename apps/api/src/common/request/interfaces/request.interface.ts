import type { HttpStatus } from '@nestjs/common';
import type { ZodType } from 'zod';

export interface IRequestValidationError {
    path: string;
    message: string;
}

export interface IRequestSchemaOptions {
    schema: ZodType;
    /** Status of the failure answer; defaults to 422. */
    httpStatus?: HttpStatus;
}
