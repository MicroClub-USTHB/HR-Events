import type { PipeTransform } from '@nestjs/common';
import type { ZodType } from 'zod';
import { RequestValidationException } from '@common/request/exceptions/request.validation.exception';

/** Parses the incoming value with a zod schema and returns the parsed output. */
export class RequestSchemaValidationPipe implements PipeTransform {
    constructor(private readonly schema: ZodType) {}

    transform(value: unknown): unknown {
        const result = this.schema.safeParse(value);
        if (!result.success) {
            const errors = result.error.issues.map(issue => ({
                path: issue.path.join('.'),
                message: issue.message,
            }));
            throw new RequestValidationException(errors);
        }

        return result.data;
    }
}
