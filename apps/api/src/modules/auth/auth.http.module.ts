import { Module } from '@nestjs/common';
import { McidModule } from '@common/mcid/mcid.module';
import { AuthDomainModule } from '@modules/auth/auth.domain.module';
import { AuthHttpService } from '@modules/auth/services/auth.http.service';

@Module({
    controllers: [],
    providers: [AuthHttpService],
    exports: [AuthHttpService],
    imports: [AuthDomainModule, McidModule],
})
export class AuthHttpModule {}
