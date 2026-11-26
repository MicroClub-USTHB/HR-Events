// Production server for the TanStack Start build (Node built-ins only).
//   dist/client  static assets (hashed files under /assets are immutable)
//   dist/server  SSR bundle: default export has fetch(Request) -> Response
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { dirname, extname, join, normalize, resolve, sep } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const clientDir = resolve(here, 'dist/client')
const port = Number(process.env.PORT ?? 3000)

const { default: app } = await import(
  pathToFileURL(resolve(here, 'dist/server/server.js')).href
)

const TYPES = {
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
}

const first = (value) =>
  String(value ?? '')
    .split(',')[0]
    .trim()

// Returns the file to serve for a GET/HEAD path under dist/client, or null.
async function staticFile(pathname) {
  let decoded
  try {
    decoded = decodeURIComponent(pathname)
  } catch {
    return null
  }
  const file = normalize(join(clientDir, decoded))
  if (file !== clientDir && !file.startsWith(clientDir + sep)) {
    return null
  }
  try {
    const info = await stat(file)
    return info.isFile() ? { file, size: info.size } : null
  } catch {
    return null
  }
}

async function sendStatic(req, res, found, pathname) {
  const immutable = pathname.startsWith('/assets/')
  res.writeHead(200, {
    'Content-Type':
      TYPES[extname(found.file).toLowerCase()] ?? 'application/octet-stream',
    'Content-Length': found.size,
    'Cache-Control': immutable
      ? 'public, max-age=31536000, immutable'
      : 'public, max-age=3600',
  })
  if (req.method === 'HEAD') {
    res.end()
    return
  }
  await pipeline(createReadStream(found.file), res)
}

function toRequest(req, res) {
  const proto = first(req.headers['x-forwarded-proto']) || 'http'
  const host =
    first(req.headers['x-forwarded-host']) ||
    req.headers.host ||
    `localhost:${port}`
  const headers = new Headers()
  for (const [name, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) {
      for (const item of value) headers.append(name, item)
    } else if (value !== undefined) {
      headers.set(name, value)
    }
  }
  const abort = new AbortController()
  res.on('close', () => {
    if (!res.writableFinished) abort.abort()
  })
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD'
  return new Request(`${proto}://${host}${req.url}`, {
    method: req.method,
    headers,
    body: hasBody ? Readable.toWeb(req) : undefined,
    duplex: hasBody ? 'half' : undefined,
    signal: abort.signal,
  })
}

async function sendResponse(res, response, method) {
  const headers = {}
  response.headers.forEach((value, name) => {
    if (name !== 'set-cookie') headers[name] = value
  })
  const cookies = response.headers.getSetCookie()
  if (cookies.length > 0) headers['set-cookie'] = cookies
  res.writeHead(response.status, response.statusText, headers)
  if (!response.body || method === 'HEAD') {
    res.end()
    return
  }
  await pipeline(Readable.fromWeb(response.body), res)
}

const server = createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url, 'http://x').pathname
    if (req.method === 'GET' || req.method === 'HEAD') {
      const found = await staticFile(pathname)
      if (found) {
        await sendStatic(req, res, found, pathname)
        return
      }
    }
    await sendResponse(res, await app.fetch(toRequest(req, res)), req.method)
  } catch (error) {
    console.error('[web] request failed:', error)
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain' })
    }
    res.end('Internal Server Error')
  }
})

server.listen(port, '0.0.0.0', () => {
  console.log(`[web] listening on 0.0.0.0:${port}`)
})

function shutdown() {
  server.close(() => process.exit(0))
  setTimeout(() => process.exit(1), 10_000).unref()
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
