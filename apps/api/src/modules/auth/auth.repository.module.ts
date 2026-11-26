import { Module } from '@nestjs/common';
import { AuthRepository } from '@modules/auth/repositories/auth.repository';

@Module({
    controllers: [],
    providers: [AuthRepository],
    exports: [AuthRepository],
    imports: [],
})
export class AuthRepositoryModule {}
