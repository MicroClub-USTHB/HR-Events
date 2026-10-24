import type { ArgumentsHost } from '@nestjs/common';
import { AppBaseExceptionFilter } from '@app/filters/app.base-exception.filter';
import { EventNotFoundException } from '@modules/event/exceptions/event.not-found.exception';

describe('AppBaseExceptionFilter', () => {
    it('maps a typed exception to its HTTP status and error envelope', () => {
        const json = vi.fn();
        const status = vi.fn().mockReturnValue({ json });
        const host = {
            switchToHttp: () => ({ getResponse: () => ({ status }) }),
        } as unknown as ArgumentsHost;

        new AppBaseExceptionFilter().catch(new EventNotFoundException(), host);

        expect(status).toHaveBeenCalledWith(404);
        expect(json).toHaveBeenCalledWith(
            expect.objectContaining({
                statusCode: 51000,
                statusCodeKey: 'notFound',
                module: 'event',
            }),
        );
    });
});
