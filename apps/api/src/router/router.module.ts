import { Module } from '@nestjs/common';
import { RouterModule as NestJsRouterModule } from '@nestjs/core';
import { RouterHttpPublicModule } from '@router/http/router.http.public.module';
import { RouterHttpStaffModule } from '@router/http/router.http.staff.module';

@Module({
    imports: [
        RouterHttpStaffModule,
        RouterHttpPublicModule,
        NestJsRouterModule.register([
            { path: 'staff', module: RouterHttpStaffModule },
            { path: 'public', module: RouterHttpPublicModule },
        ]),
    ],
})
export class RouterModule {}
