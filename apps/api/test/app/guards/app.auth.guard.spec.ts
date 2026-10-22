import type { ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { AppUnauthorizedException } from '@app/exceptions/app.unauthorized.exception';
import { AppAuthGuard } from '@app/guards/app.auth.guard';

describe('AppAuthGuard', () => {
    const reflector = { getAllAndOverride: vi.fn() };
    const guard = new AppAuthGuard(reflector as unknown as Reflector);
    const context = {
        getHandler: () => undefined,
        getClass: () => undefined,
    } as unknown as ExecutionContext;

    it('lets a public route through', () => {
        reflector.getAllAndOverride.mockReturnValue(true);

        expect(guard.canActivate(context)).toBe(true);
    });

    it('refuses every route that is not public', () => {
        reflector.getAllAndOverride.mockReturnValue(undefined);

        expect(() => guard.canActivate(context)).toThrow(
            AppUnauthorizedException,
        );
    });
});
