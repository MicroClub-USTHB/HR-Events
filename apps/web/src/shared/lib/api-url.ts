import { env } from '@/shared/lib/env'

/**
 * Joins a path onto the API base URL and keeps any path the base has (in production the base is
 * `https://<host>/api`). `new URL('/v1/x', base)` must not be used for this: a path starting with
 * `/` replaces the base's path and silently drops the `/api` prefix.
 */
export function apiUrl(path: string, base: string = env.VITE_API_URL): string {
  return `${base.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`
}
