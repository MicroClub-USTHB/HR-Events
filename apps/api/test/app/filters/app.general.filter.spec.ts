import { Logger } from '@nestjs/common';
import type { ArgumentsHost } from '@nestjs/common';
import { AppGeneralFilter } from '@app/filters/app.general.filter';
import { describeErrorForLog } from '@common/log/utils/log.error.util';

describe('AppGeneralFilter', () => {
    it('answers 500 and never leaks the cause', () => {
        vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
        const json = vi.fn();
        const status = vi.fn().mockReturnValue({ json });
        const host = {
            switchToHttp: () => ({ getResponse: () => ({ status }) }),
        } as unknown as ArgumentsHost;

        new AppGeneralFilter().catch(new Error('secret detail'), host);

        expect(status).toHaveBeenCalledWith(500);
        expect(JSON.stringify(json.mock.calls[0])).not.toContain(
            'secret detail',
        );
    });

    it('logs the error as describeErrorForLog describes it', () => {
        const error = vi
            .spyOn(Logger.prototype, 'error')
            .mockImplementation(() => undefined);
        error.mockClear();
        const status = vi.fn().mockReturnValue({ json: vi.fn() });
        const host = {
            switchToHttp: () => ({ getResponse: () => ({ status }) }),
        } as unknown as ArgumentsHost;
        const cause = new Error('amina@example.com');

        new AppGeneralFilter().catch(cause, host);

        expect(error).toHaveBeenCalledWith(describeErrorForLog(cause));
    });
});
