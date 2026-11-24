import { VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from '@app/app.module';
import type { IAppConfig } from '@configs/app.config';
import { setupTrustProxy } from '@configs/proxy.config';
import { setupSwagger } from '@configs/swagger.config';

async function bootstrap(): Promise<void> {
    const app = await NestFactory.create<NestExpressApplication>(AppModule);
    const configService = app.get(ConfigService);
    const http = configService.getOrThrow<IAppConfig['http']>('app.http');
    const cors = configService.getOrThrow<IAppConfig['cors']>('app.cors');
    const env = configService.getOrThrow<IAppConfig['env']>('app.env');

    setupTrustProxy(app, http.trustProxyHops);
    app.enableVersioning({ type: VersioningType.URI });
    app.enableCors({ origin: cors.origin, credentials: true });
    app.enableShutdownHooks();
    setupSwagger(app, env);

    await app.listen(http.port);
}

await bootstrap();
