import type { ArgumentsHost } from '@nestjs/common';
import { AppBaseExceptionFilter } from '@app/filters/app.base-exception.filter';
import { EventNotFoundException } from '@modules/event/exceptions/event.not-found.exception';
import { Logger } from '@nestjs/common';
import { AppUnknownException } from '@app/exceptions/app.unknown.exception';
import { describeErrorForLog } from '@common/log/utils/log.error.util';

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

    it('logs the cause of a 500 as describeErrorForLog describes it', () => {
        const error = vi
            .spyOn(Logger.prototype, 'error')
            .mockImplementation(() => undefined);
        error.mockClear();
        const status = vi.fn().mockReturnValue({ json: vi.fn() });
        const host = {
            switchToHttp: () => ({ getResponse: () => ({ status }) }),
        } as unknown as ArgumentsHost;
        const cause = new Error('amina@example.com');
        const exception = new AppUnknownException(cause);

        new AppBaseExceptionFilter().catch(exception, host);

        expect(error).toHaveBeenCalledWith(
            `${exception.message}: ${describeErrorForLog(cause)}`,
        );
    });
});
