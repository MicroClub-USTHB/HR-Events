import { Module } from '@nestjs/common';
import { RouterModule as NestJsRouterModule } from '@nestjs/core';
import { RouterHttpStaffModule } from '@router/http/router.http.staff.module';

@Module({
    imports: [
        RouterHttpStaffModule,
        NestJsRouterModule.register([
            { path: 'staff', module: RouterHttpStaffModule },
        ]),
    ],
})
export class RouterModule {}
