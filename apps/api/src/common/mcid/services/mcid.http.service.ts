import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { z } from 'zod';
import { McidBadResponseException } from '@common/mcid/exceptions/mcid.bad-response.exception';
import { McidResponseException } from '@common/mcid/exceptions/mcid.response.exception';
import { McidUnauthorizedException } from '@common/mcid/exceptions/mcid.unauthorized.exception';
import { McidUnavailableException } from '@common/mcid/exceptions/mcid.unavailable.exception';
import type { IMcidConfig } from '@configs/mcid.config';

@Injectable()
export class McidHttpService {
    private readonly logger = new Logger(McidHttpService.name);
    private readonly config: IMcidConfig;

    constructor(private readonly configService: ConfigService) {
        this.config = this.configService.getOrThrow<IMcidConfig>('mcid');
    }

    private isIdempotent(
        method: string,
        headers?: Record<string, string>,
    ): boolean {
        const m = method.toUpperCase();
        if (m === 'GET' || m === 'PUT' || m === 'DELETE' || m === 'HEAD') {
            return true;
        }

        if (headers) {
            const hasIdempotencyKey = Object.keys(headers).some(
                k => k.toLowerCase() === 'idempotency-key',
            );
            if (hasIdempotencyKey) {
                return true;
            }
        }

        return false;
    }

    // Path segments of digits are Discord IDs (members, servers, roles): logged as `:id`.
    private pathForLog(url: string): string {
        const { pathname } = new URL(url);

        return pathname.replace(/\/\d+(?=\/|$)/g, '/:id');
    }

    private async sleep(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    private async executeFetch(
        url: string,
        init: RequestInit,
    ): Promise<Response> {
        const method = (init.method ?? 'GET').toUpperCase();
        const headers = init.headers as Record<string, string> | undefined;
        const idempotent = this.isIdempotent(method, headers);
        const maxAttempts = idempotent ? 3 : 1;
        const logPath = this.pathForLog(url);

        let lastError: unknown = null;

        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                const signal = AbortSignal.timeout(this.config.timeoutMs);
                const response = await fetch(url, { ...init, signal });

                if (response.status === 401 || response.status === 403) {
                    throw new McidUnauthorizedException();
                }

                if (response.status >= 400 && response.status < 500) {
                    let errorMessage = `MCID responded with status ${response.status}`;
                    try {
                        const errJson = (await response.json()) as Record<
                            string,
                            unknown
                        >;
                        if (typeof errJson?.message === 'string') {
                            errorMessage = errJson.message;
                        } else if (typeof errJson?.error === 'string') {
                            errorMessage = errJson.error;
                        }
                    } catch {
                        // ignore non-json error body
                    }
                    throw new McidResponseException(
                        response.status,
                        errorMessage,
                    );
                }

                if (response.status >= 500) {
                    if (idempotent && attempt < maxAttempts) {
                        this.logger.warn(
                            `MCID server error (${response.status}) on ${method} ${logPath}, retrying attempt ${attempt + 1}/${maxAttempts}...`,
                        );
                        await this.sleep(attempt * 50);
                        continue;
                    }
                    throw new McidUnavailableException(
                        `MCID server error (${response.status})`,
                    );
                }

                return response;
            } catch (error) {
                if (
                    error instanceof McidUnauthorizedException ||
                    error instanceof McidResponseException
                ) {
                    throw error;
                }

                if (error instanceof McidUnavailableException) {
                    lastError = error;
                    if (idempotent && attempt < maxAttempts) {
                        this.logger.warn(
                            `MCID unavailable on ${method} ${logPath}, retrying attempt ${attempt + 1}/${maxAttempts}...`,
                        );
                        await this.sleep(attempt * 50);
                        continue;
                    }
                    throw error;
                }

                lastError = error;
                if (idempotent && attempt < maxAttempts) {
                    this.logger.warn(
                        `MCID request error for ${method} ${logPath}, retrying attempt ${attempt + 1}/${maxAttempts}...`,
                    );
                    await this.sleep(attempt * 50);
                    continue;
                }

                this.logger.warn(`MCID request error for ${method} ${logPath}`);
                throw new McidUnavailableException(
                    'MCID is unreachable or timed out',
                    lastError,
                );
            }
        }

        throw new McidUnavailableException(
            'MCID is unreachable or timed out',
            lastError,
        );
    }

    private async parseResponse<T>(
        response: Response,
        schema: z.ZodType<T>,
    ): Promise<T> {
        let json: unknown;
        try {
            json = await response.json();
        } catch (error) {
            throw new McidBadResponseException('MCID returned non-JSON body', {
                cause: String(error),
            });
        }

        const parseResult = schema.safeParse(json);
        if (!parseResult.success) {
            throw new McidBadResponseException(
                'MCID response failed schema validation',
                {
                    issues: parseResult.error.issues,
                },
            );
        }

        return parseResult.data;
    }

    private async sendWithBody<T>(
        method: 'POST' | 'PUT' | 'PATCH',
        path: string,
        body: unknown,
        schema?: z.ZodType<T>,
        customHeaders?: Record<string, string>,
    ): Promise<T> {
        const url = `${this.config.baseUrl}${path}`;
        const rawBody =
            typeof body === 'string' ? body : JSON.stringify(body ?? {});

        const headers: Record<string, string> = {
            'X-API-Key': this.config.apiKey,
            'Content-Type': 'application/json',
            Accept: 'application/json',
            ...customHeaders,
        };

        const response = await this.executeFetch(url, {
            method,
            headers,
            body: rawBody,
        });

        if (!schema) {
            return undefined as T;
        }

        return this.parseResponse(response, schema);
    }

    getConfig(): IMcidConfig {
        return this.config;
    }

    async get<T>(path: string, schema: z.ZodType<T>): Promise<T> {
        const url = `${this.config.baseUrl}${path}`;
        const response = await this.executeFetch(url, {
            method: 'GET',
            headers: {
                'X-API-Key': this.config.apiKey,
                Accept: 'application/json',
            },
        });

        return this.parseResponse(response, schema);
    }

    async post<T>(
        path: string,
        body: unknown,
        schema?: z.ZodType<T>,
        customHeaders?: Record<string, string>,
    ): Promise<T> {
        return this.sendWithBody('POST', path, body, schema, customHeaders);
    }

    async put<T>(
        path: string,
        body: unknown,
        schema?: z.ZodType<T>,
        customHeaders?: Record<string, string>,
    ): Promise<T> {
        return this.sendWithBody('PUT', path, body, schema, customHeaders);
    }

    async patch<T>(
        path: string,
        body: unknown,
        schema?: z.ZodType<T>,
        customHeaders?: Record<string, string>,
    ): Promise<T> {
        return this.sendWithBody('PATCH', path, body, schema, customHeaders);
    }

    async delete<T>(
        path: string,
        schema?: z.ZodType<T>,
        customHeaders?: Record<string, string>,
    ): Promise<T> {
        const url = `${this.config.baseUrl}${path}`;

        const headers: Record<string, string> = {
            'X-API-Key': this.config.apiKey,
            Accept: 'application/json',
            ...customHeaders,
        };

        const response = await this.executeFetch(url, {
            method: 'DELETE',
            headers,
        });

        if (!schema) {
            return undefined as T;
        }

        return this.parseResponse(response, schema);
    }
}
