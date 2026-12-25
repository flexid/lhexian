/**
 * Packs the generated site for the host.
 *
 * The site in `.output/public` is what the tests have run against. This script copies it, unchanged, into the
 * layout that Vercel takes as a finished build (`.vercel/output`, Build Output API version 3) and writes the
 * routing file next to it. The deploy uploads that folder with `vercel deploy --prebuilt`; the host builds
 * nothing itself.
 *
 * Usage: node scripts/pack-site.ts [--from .output/public] [--to .vercel/output]
 */
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

/** One rule of the routing file. A rule with `handle` starts a phase; the rules after it belong to it. */
export interface OutputRoute {
  handle?: 'filesystem' | 'error'
  src?: string
  dest?: string
  status?: number
  headers?: Record<string, string>
  continue?: boolean
}

/** The routing file of a finished build. */
export interface OutputConfig {
  version: 3
  routes: OutputRoute[]
}

const KEEP_FOREVER = { 'cache-control': 'public, max-age=31536000, immutable' }

/** A file of the dictionary whose name carries the fingerprint of its content. */
export const FINGERPRINTED_LEXICON_FILE = '^/_lexicon/[^/]+\\.[0-9a-f]{10}\\.(?:json|txt)$'

/** The file that tells an open page which build is the newest. It has the same name in every build. */
export const NEWEST_BUILD_FILE = '^/_nuxt/builds/latest\\.json$'

/** Builds the routing file. Exported for tests. */
export function outputConfig(): OutputConfig {
  return {
    version: 3,
    routes: [
      // Headers first. A later rule wins from an earlier one for the same path.
      // The bundler puts a fingerprint in the name of every file in /_nuxt/, so a browser may keep them.
      { src: '^/_nuxt/.*$', headers: KEEP_FOREVER, continue: true },
      { src: NEWEST_BUILD_FILE, headers: { 'cache-control': 'public, max-age=0, must-revalidate' }, continue: true },
      { src: FINGERPRINTED_LEXICON_FILE, headers: KEEP_FOREVER, continue: true },
      // Then the files themselves.
      { handle: 'filesystem' },
      // A script of an older build that is gone must not be remembered as missing, nor answered with a page.
      { src: '^/_nuxt/.*$', status: 404, headers: { 'cache-control': 'no-store' } },
      // What is still not found gets the 404 page of the site, not the one of the host.
      { handle: 'error' },
      { src: '^/(?!_nuxt/).*$', status: 404, dest: '/404.html' },
    ],
  }
}

/** Copies the site and writes the routing file. Returns the number of entries at the top of the copied site. */
export function packSite(from: string, to: string): number {
  if (!existsSync(join(from, '404.html'))) {
    throw new Error(`${from} holds no generated site. Run "pnpm generate" first.`)
  }
  rmSync(to, { recursive: true, force: true })
  mkdirSync(to, { recursive: true })
  cpSync(from, join(to, 'static'), { recursive: true })
  writeFileSync(join(to, 'config.json'), `${JSON.stringify(outputConfig(), null, 2)}\n`, 'utf8')
  return readdirSync(join(to, 'static')).length
}

/** Reads the value that follows a command line flag. */
function option(args: string[], name: string, fallback: string): string {
  const index = args.indexOf(name)
  return index === -1 ? fallback : (args[index + 1] ?? fallback)
}

// Run only when this file is the entry point, not when a test imports it.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  const from = resolve(option(args, '--from', '.output/public'))
  const to = resolve(option(args, '--to', '.vercel/output'))
  try {
    packSite(from, to)
    console.log(`Packed ${from} into ${to}.`)
  }
  catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  }
}
