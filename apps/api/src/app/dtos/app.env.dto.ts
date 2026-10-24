import { z } from 'zod';

/**
 * Validates the process environment.
 * @public
 */
export const AppEnvSchema = z.object({
    NODE_ENV: z
        .enum(['development', 'test', 'production'])
        .default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    DATABASE_URL: z.string().min(1),
    WEB_ORIGIN: z.string().url().default('http://localhost:3000'),

    // MCID
    MCID_BASE_URL: z.string().url().default('http://localhost:3001'),
    MCID_API_KEY: z.string().default('dev_mcid_api_key'),
    MCID_PROJECT_ID: z.string().default('dev_mcid_project_id'),
    MCID_SERVER_ID: z.string().default('dev_mcid_server_id'),
    MCID_REDIRECT_URI: z
        .string()
        .url()
        .default('http://localhost:3000/auth/callback'),

    // Secrets encryption (AES-256-GCM 32-byte key)
    SECRETS_ENCRYPTION_KEY: z
        .string()
        .min(32)
        .default(
            '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
        ),

    // Background workers
    WORKERS_ENABLED: z
        .union([z.boolean(), z.string()])
        .transform(v =>
            typeof v === 'boolean' ? v : v !== 'false' && v !== '0',
        )
        .default(true),
    QUEUE_INTERVAL_SECONDS: z.coerce.number().int().positive().default(10),
    PULL_INTERVAL_SECONDS: z.coerce.number().int().positive().default(60),

    // Email
    EMAIL_PROVIDER: z.enum(['log', 'gmail']).default('log'),
});

/**
 * Validated environment variables, inferred from `AppEnvSchema`.
 * @public
 */
export type AppEnvDto = z.infer<typeof AppEnvSchema>;
