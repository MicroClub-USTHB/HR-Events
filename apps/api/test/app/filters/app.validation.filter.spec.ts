import { HttpStatus } from '@nestjs/common';
import type { ArgumentsHost } from '@nestjs/common';
import { AppValidationFilter } from '@app/filters/app.validation.filter';
import { RequestValidationException } from '@common/request/exceptions/request.validation.exception';

describe('AppValidationFilter', () => {
    it('answers 422 with the per-field errors', () => {
        const json = vi.fn();
        const status = vi.fn().mockReturnValue({ json });
        const host = {
            switchToHttp: () => ({ getResponse: () => ({ status }) }),
        } as unknown as ArgumentsHost;
        const errors = [{ path: 'page', message: 'Too small' }];

        new AppValidationFilter().catch(
            new RequestValidationException(errors),
            host,
        );

        expect(status).toHaveBeenCalledWith(422);
        expect(json).toHaveBeenCalledWith(expect.objectContaining({ errors }));
    });

    it('answers the status the route asked for', () => {
        const json = vi.fn();
        const status = vi.fn().mockReturnValue({ json });
        const host = {
            switchToHttp: () => ({ getResponse: () => ({ status }) }),
        } as unknown as ArgumentsHost;

        new AppValidationFilter().catch(
            new RequestValidationException([], HttpStatus.BAD_REQUEST),
            host,
        );

        expect(status).toHaveBeenCalledWith(400);
    });
});
