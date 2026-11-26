import { Module } from '@nestjs/common';
import { SecretService } from '@common/secret/services/secret.service';

@Module({
    providers: [SecretService],
    exports: [SecretService],
})
export class SecretModule {}
