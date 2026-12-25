/**
 * Minimal static file server for the generated site in `.output/public`.
 * Used by the end-to-end tests, so they exercise exactly what a static host would serve: no server routes.
 *
 * Usage: node scripts/serve-static.ts [--port 4173] [--dir .output/public]
 */
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize, resolve } from 'node:path'

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.mp3': 'audio/mpeg',
}

/** Reads the value that follows a command line flag. */
function option(name: string, fallback: string): string {
  const index = process.argv.indexOf(name)
  return index === -1 ? fallback : (process.argv[index + 1] ?? fallback)
}

const port = Number(option('--port', '4173'))
const root = resolve(option('--dir', '.output/public'))

/** Maps a URL path to a file inside the root, or returns undefined when there is none. */
function resolveFile(urlPath: string): string | undefined {
  const safePath = normalize(decodeURIComponent(urlPath)).replace(/^(\.\.[/\\])+/, '')
  const candidates = [safePath, join(safePath, 'index.html'), `${safePath}.html`]
  for (const candidate of candidates) {
    const file = join(root, candidate)
    if (file.startsWith(root) && existsSync(file) && statSync(file).isFile()) return file
  }
  return undefined
}

createServer((request, response) => {
  const urlPath = new URL(request.url ?? '/', 'http://localhost').pathname
  const file = resolveFile(urlPath)
  if (file) {
    response.writeHead(200, { 'content-type': MIME_TYPES[extname(file)] ?? 'application/octet-stream' })
    createReadStream(file).pipe(response)
    return
  }
  // Unknown path: answer like a static host does, with the generated 404 page.
  const notFound = join(root, '404.html')
  response.writeHead(404, { 'content-type': 'text/html; charset=utf-8' })
  if (existsSync(notFound)) createReadStream(notFound).pipe(response)
  else response.end('Not found')
}).listen(port, () => {
  console.log(`Serving ${root} at http://localhost:${port}`)
})
