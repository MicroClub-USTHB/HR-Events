import { VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '@app/app.module';
import type { IAppConfig } from '@configs/app.config';

async function bootstrap(): Promise<void> {
    const app = await NestFactory.create(AppModule);
    const configService = app.get(ConfigService);
    const http = configService.getOrThrow<IAppConfig['http']>('app.http');
    const cors = configService.getOrThrow<IAppConfig['cors']>('app.cors');

    app.enableVersioning({ type: VersioningType.URI });
    app.enableCors({ origin: cors.origin, credentials: true });
    app.enableShutdownHooks();

    await app.listen(http.port);
}

await bootstrap();
