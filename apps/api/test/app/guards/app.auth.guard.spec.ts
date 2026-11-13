import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AppPublicMetaKey } from '@app/constants/app.constant';
import type { IAppPublicOptions } from '@app/decorators/app.decorator';
import { AppUnauthorizedException } from '@app/exceptions/app.unauthorized.exception';
import { AppAuthGuard } from '@app/guards/app.auth.guard';
import { AuthPublicController } from '@modules/auth/controllers/auth.public.controller';
import { AuthStaffController } from '@modules/auth/controllers/auth.staff.controller';
import type { AuthDomain } from '@modules/auth/domains/auth.domain';
import { AuthUtil } from '@modules/auth/utils/auth.util';
import { CheckinStaffController } from '@modules/checkin/controllers/checkin.staff.controller';
import {
    DiscordLayoutStaffController,
    DiscordStaffController,
} from '@modules/discord/controllers/discord.staff.controller';
import { EmailStaffController } from '@modules/email/controllers/email.staff.controller';
import { EventStaffController } from '@modules/event/controllers/event.staff.controller';
import { FormPublicController } from '@modules/form/controllers/form.public.controller';
import { FormStaffController } from '@modules/form/controllers/form.staff.controller';
import {
    PersonStaffController,
    PersonTypeStaffController,
} from '@modules/person/controllers/person.staff.controller';
import { ReviewStaffController } from '@modules/review/controllers/review.staff.controller';
import { SubmissionPublicController } from '@modules/submission/controllers/submission.public.controller';
import { SubmissionStaffController } from '@modules/submission/controllers/submission.staff.controller';
import { TeamStaffController } from '@modules/team/controllers/team.staff.controller';
import { WorkflowStaffController } from '@modules/workflow/controllers/workflow.staff.controller';

describe('AppAuthGuard', () => {
    let reflector: { getAllAndOverride: ReturnType<typeof vi.fn> };
    let authDomain: { verifySessionToken: ReturnType<typeof vi.fn> };
    let authUtil: AuthUtil;
    let guard: AppAuthGuard;

    const createContext = (cookieHeader?: string) => {
        const req: {
            headers: { cookie?: string };
            discordId?: string;
            session?: unknown;
        } = {
            headers: { cookie: cookieHeader },
        };
        return {
            getHandler: () => undefined,
            getClass: () => undefined,
            switchToHttp: () => ({
                getRequest: () => req,
            }),
            req,
        } as unknown as ExecutionContext & { req: typeof req };
    };

    beforeEach(() => {
        reflector = { getAllAndOverride: vi.fn() };
        authDomain = { verifySessionToken: vi.fn() };
        authUtil = new AuthUtil();
        guard = new AppAuthGuard(
            reflector as unknown as Reflector,
            authDomain as unknown as AuthDomain,
            authUtil,
        );
    });

    it('lets a public route through without checking session', () => {
        reflector.getAllAndOverride.mockReturnValue(true);
        const ctx = createContext();

        expect(guard.canActivate(ctx)).toBe(true);
        expect(authDomain.verifySessionToken).not.toHaveBeenCalled();
    });

    it('refuses non-public route when session cookie is missing', () => {
        reflector.getAllAndOverride.mockReturnValue(undefined);
        const ctx = createContext();

        expect(() => guard.canActivate(ctx)).toThrow(AppUnauthorizedException);
    });

    it('refuses non-public route when session token fails verification', () => {
        reflector.getAllAndOverride.mockReturnValue(undefined);
        authDomain.verifySessionToken.mockImplementation(() => {
            throw new Error('tampered');
        });
        const ctx = createContext('hr_session=tampered.token');

        expect(() => guard.canActivate(ctx)).toThrow(AppUnauthorizedException);
    });

    it('authenticates valid session, attaches discordId and session to request', () => {
        reflector.getAllAndOverride.mockReturnValue(undefined);
        authDomain.verifySessionToken.mockReturnValue({
            discordId: '123456789012345678',
            expiresAt: 2000000000,
            cachedCheckinGrant: true,
        });

        const ctx = createContext('hr_session=valid.token');
        const allowed = guard.canActivate(ctx);

        expect(allowed).toBe(true);
        expect(ctx.req.discordId).toBe('123456789012345678');
        expect(ctx.req.session).toEqual({
            discordId: '123456789012345678',
            expiresAt: 2000000000,
            cachedCheckinGrant: true,
        });
    });

    describe('Pinned Public Routes Specification', () => {
        const realReflector = new Reflector();

        const ALL_CONTROLLERS = [
            AuthPublicController,
            AuthStaffController,
            EventStaffController,
            TeamStaffController,
            PersonStaffController,
            PersonTypeStaffController,
            WorkflowStaffController,
            FormStaffController,
            FormPublicController,
            SubmissionStaffController,
            SubmissionPublicController,
            CheckinStaffController,
            ReviewStaffController,
            EmailStaffController,
            DiscordStaffController,
            DiscordLayoutStaffController,
        ];

        const EXPECTED_PINNED_PUBLIC_ROUTES = [
            {
                controller: 'AuthPublicController',
                method: 'login',
                reason: 'OAuth SSO entry point to redirect to MCID',
            },
            {
                controller: 'AuthPublicController',
                method: 'callback',
                reason: 'OAuth callback entry point from MCID',
            },
            {
                controller: 'AuthStaffController',
                method: 'logout',
                reason: 'Unconditional session cookie clearance',
            },
            {
                controller: 'FormPublicController',
                method: 'getPublicDefinition',
                reason: 'Public form definition for participants',
            },
            {
                controller: 'SubmissionPublicController',
                method: 'submitAnswers',
                reason: 'Public form registration submission',
            },
        ];

        it('matches the pinned list of public routes exactly with verified reasons', () => {
            const discoveredPublicRoutes: Array<{
                controller: string;
                method: string;
                reason: string;
            }> = [];

            for (const ControllerClass of ALL_CONTROLLERS) {
                const proto = ControllerClass.prototype as Record<string, any>;
                const methodNames = Object.getOwnPropertyNames(proto).filter(
                    name => name !== 'constructor',
                );

                for (const methodName of methodNames) {
                    const handler = proto[methodName];
                    const meta = realReflector.get<
                        boolean | IAppPublicOptions | undefined
                    >(AppPublicMetaKey, handler);

                    if (meta) {
                        const reason =
                            typeof meta === 'object' && 'reason' in meta
                                ? meta.reason
                                : '';
                        discoveredPublicRoutes.push({
                            controller: ControllerClass.name,
                            method: methodName,
                            reason,
                        });
                    }
                }
            }

            expect(discoveredPublicRoutes).toHaveLength(
                EXPECTED_PINNED_PUBLIC_ROUTES.length,
            );

            for (const expected of EXPECTED_PINNED_PUBLIC_ROUTES) {
                const found = discoveredPublicRoutes.find(
                    r =>
                        r.controller === expected.controller &&
                        r.method === expected.method,
                );
                expect(found).toBeDefined();
                expect(found?.reason).toBe(expected.reason);
                expect(found?.reason.length).toBeGreaterThan(10);
            }
        });

        it('ensures no other staff controller routes are exposed publicly', () => {
            const staffControllers = [
                AuthStaffController,
                EventStaffController,
                TeamStaffController,
                PersonStaffController,
                PersonTypeStaffController,
                WorkflowStaffController,
                FormStaffController,
                SubmissionStaffController,
                CheckinStaffController,
                ReviewStaffController,
                EmailStaffController,
                DiscordStaffController,
                DiscordLayoutStaffController,
            ];

            for (const ControllerClass of staffControllers) {
                const proto = ControllerClass.prototype as Record<string, any>;
                const methodNames = Object.getOwnPropertyNames(proto).filter(
                    name => name !== 'constructor',
                );

                for (const methodName of methodNames) {
                    if (
                        ControllerClass === AuthStaffController &&
                        methodName === 'logout'
                    ) {
                        continue;
                    }

                    const handler = proto[methodName];
                    const isPublic = realReflector.get<boolean | undefined>(
                        AppPublicMetaKey,
                        handler,
                    );
                    expect(
                        isPublic,
                        `Staff route ${ControllerClass.name}.${methodName} must NOT be public`,
                    ).toBeUndefined();
                }
            }
        });
    });
});
