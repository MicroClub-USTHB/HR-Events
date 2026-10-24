import type { ZodType } from 'zod';

export interface IRequestValidationError {
    path: string;
    message: string;
}

export interface IRequestSchemaOptions {
    schema: ZodType;
}
