import { env } from './env'
import { ApiError } from '../types'

// Single instance for all features. Cookies ride along via credentials: 'include'.
// TODO: forward the request cookie during SSR and dedupe token refresh once auth lands.
export async function apiClient<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${env.VITE_API_URL}${path}`, {
    ...init,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })
  if (!res.ok) throw new ApiError(res.status, res.statusText, await res.json().catch(() => undefined))
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T)
}
