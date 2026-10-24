import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { z } from 'zod';
import { McidBadResponseException } from '@common/mcid/exceptions/mcid.bad-response.exception';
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

    private async executeFetch(
        url: string,
        init: RequestInit,
    ): Promise<Response> {
        try {
            const signal = AbortSignal.timeout(this.config.timeoutMs);
            const response = await fetch(url, { ...init, signal });

            if (response.status === 401 || response.status === 403) {
                throw new McidUnauthorizedException();
            }

            if (response.status >= 500) {
                throw new McidUnavailableException(
                    `MCID server error (${response.status})`,
                );
            }

            if (!response.ok) {
                throw new McidUnavailableException(
                    `MCID request failed with status ${response.status}`,
                );
            }

            return response;
        } catch (error) {
            if (
                error instanceof McidUnauthorizedException ||
                error instanceof McidUnavailableException
            ) {
                throw error;
            }

            // Timeout or network drop
            this.logger.warn(`MCID request error for ${url}`);
            throw new McidUnavailableException(
                'MCID is unreachable or timed out',
                error,
            );
        }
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
            method: 'POST',
            headers,
            body: rawBody,
        });

        if (!schema) {
            return undefined as T;
        }

        return this.parseResponse(response, schema);
    }

    async put<T>(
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
            method: 'PUT',
            headers,
            body: rawBody,
        });

        if (!schema) {
            return undefined as T;
        }

        return this.parseResponse(response, schema);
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
