import { Module } from '@nestjs/common';
import { AuthHttpModule } from '@modules/auth/auth.http.module';
import { AuthPublicController } from '@modules/auth/controllers/auth.public.controller';

@Module({
    controllers: [AuthPublicController],
    imports: [AuthHttpModule],
    providers: [],
    exports: [],
})
export class RouterHttpPublicModule {}
