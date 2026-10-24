import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppBaseExceptionFilter } from '@app/filters/app.base-exception.filter';
import { AppGeneralFilter } from '@app/filters/app.general.filter';
import { AppHttpFilter } from '@app/filters/app.http.filter';
import { AppValidationFilter } from '@app/filters/app.validation.filter';
import { AppAuthGuard } from '@app/guards/app.auth.guard';
import { AppPermissionGuard } from '@app/guards/app.permission.guard';
import { CommonModule } from '@common/common.module';
import { Configs } from '@configs/index';
import { AuthDomainModule } from '@modules/auth/auth.domain.module';
import { RouterModule } from '@router/router.module';

@Module({
    imports: [
        ConfigModule.forRoot({ isGlobal: true, cache: true, load: Configs }),
        ThrottlerModule.forRoot([
            {
                name: 'default',
                ttl: 60000,
                limit: 100,
            },
        ]),
        CommonModule,
        AuthDomainModule,
        RouterModule,
    ],
    providers: [
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        { provide: APP_GUARD, useClass: AppAuthGuard },
        { provide: APP_GUARD, useClass: AppPermissionGuard },
        // Nest evaluates filters in reverse: the most specific catch runs first.
        { provide: APP_FILTER, useClass: AppGeneralFilter },
        { provide: APP_FILTER, useClass: AppBaseExceptionFilter },
        { provide: APP_FILTER, useClass: AppHttpFilter },
        { provide: APP_FILTER, useClass: AppValidationFilter },
    ],
})
export class AppModule {}
