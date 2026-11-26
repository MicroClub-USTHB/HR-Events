import axios from 'axios'
import { createIsomorphicFn } from '@tanstack/react-start'
import { getRequestHeader } from '@tanstack/react-start/server'
import { env } from './env'
import { ApiError } from '../types'

// During SSR the browser's cookie is not attached automatically, so forward it.
const getServerCookie = createIsomorphicFn()
  .server(() => getRequestHeader('cookie'))
  .client(() => undefined)

// The one axios instance. Never call axios/fetch anywhere else: configure here, use everywhere.
export const apiClient = axios.create({
  baseURL: env.VITE_API_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

apiClient.interceptors.request.use((config) => {
  const cookie = getServerCookie()
  if (cookie) {
    config.headers.set('Cookie', cookie)
  }
  // Multipart uploads: the browser writes the boundary itself, so the JSON default must not be sent.
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    config.headers.delete('Content-Type')
  }
  return config
})

// Concurrent 401s trigger a single redirect. Sessions come from MCID sign-in, so there is no refresh call.
let redirectingToLogin = false
const AUTH_ME_PATH = '/v1/staff/auth/me'

function handleUnauthorized() {
  if (typeof window === 'undefined' || redirectingToLogin) {
    return
  }
  if (window.location.pathname.startsWith('/login')) {
    return
  }
  redirectingToLogin = true
  window.location.assign('/login')
}

apiClient.interceptors.response.use(undefined, (error: unknown) => {
  if (!axios.isAxiosError(error)) {
    return Promise.reject(error)
  }
  const status = error.response?.status ?? 0
  // The route guards own a 401 on /auth/me and redirect themselves; a second, full-page redirect would duplicate it.
  if (status === 401 && error.config?.url !== AUTH_ME_PATH) {
    handleUnauthorized()
  }
  const body: unknown = error.response?.data
  const message =
    typeof body === 'object' &&
    body !== null &&
    'message' in body &&
    typeof body.message === 'string'
      ? body.message
      : error.message
  return Promise.reject(new ApiError(status, message, body))
})
