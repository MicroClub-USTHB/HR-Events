import { Controller, Get, Module, Req } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { setupTrustProxy } from '@configs/proxy.config';

@Controller('whoami')
class WhoAmIController {
    @Get()
    whoAmI(@Req() req: { ip: string }): { ip: string } {
        return { ip: req.ip };
    }
}

@Module({ controllers: [WhoAmIController] })
class WhoAmIModule {}

async function build(hops: number): Promise<NestExpressApplication> {
    const moduleRef = await Test.createTestingModule({
        imports: [WhoAmIModule],
    }).compile();
    const app = moduleRef.createNestApplication<NestExpressApplication>();
    setupTrustProxy(app, hops);
    await app.init();

    return app;
}

describe('setupTrustProxy', () => {
    it('ignores X-Forwarded-For when no proxy is trusted (0 hops)', async () => {
        const app = await build(0);
        const res = await request(app.getHttpServer())
            .get('/whoami')
            .set('X-Forwarded-For', '203.0.113.7');

        expect(res.body.ip).not.toBe('203.0.113.7');
        await app.close();
    });

    it('uses the client address Caddy forwarded when one hop is trusted', async () => {
        const app = await build(1);
        const res = await request(app.getHttpServer())
            .get('/whoami')
            .set('X-Forwarded-For', '203.0.113.7');

        expect(res.body.ip).toBe('203.0.113.7');
        await app.close();
    });

    it('does not let a client spoof the address through an extra header entry', async () => {
        const app = await build(1);
        const res = await request(app.getHttpServer())
            .get('/whoami')
            .set('X-Forwarded-For', '198.51.100.9, 203.0.113.7');

        // One trusted hop: the rightmost entry (added by our proxy) wins.
        expect(res.body.ip).toBe('203.0.113.7');
        await app.close();
    });
});
