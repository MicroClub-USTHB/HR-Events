import { z } from 'zod';
import { RequestValidationException } from '@common/request/exceptions/request.validation.exception';
import { RequestSchemaValidationPipe } from '@common/request/pipes/request.schema-validation.pipe';

describe('RequestSchemaValidationPipe', () => {
    const pipe = new RequestSchemaValidationPipe(
        z.object({ page: z.coerce.number().min(1) }),
    );

    it('returns the parsed output', () => {
        expect(pipe.transform({ page: '3' })).toEqual({ page: 3 });
    });

    it('throws a RequestValidationException listing each failing path', () => {
        expect(() => pipe.transform({ page: '0' })).toThrow(
            RequestValidationException,
        );
        try {
            pipe.transform({ page: '0' });
        } catch (error) {
            expect((error as RequestValidationException).errors[0]?.path).toBe(
                'page',
            );
        }
    });
});
