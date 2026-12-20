import { existsSync, readFileSync, statSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import path from 'node:path'
import { gzipSync } from 'node:zlib'

const TYPES: Record<string, string> = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.html': 'text/html',
}

/**
 * Serves a remote's `dist` the way a CDN would: static files, CORS open, always
 * revalidated. It re-reads the directory on every request, so a rebuilt remote
 * is live without restarting anything. `delayMs` and `stop()` stand in for a
 * slow or dead remote.
 */
export class RemoteServer {
  delayMs = 0
  readonly requests: string[] = []
  private server?: Server

  private readonly root: string
  private readonly port: number

  constructor(root: string, port: number) {
    this.root = root
    this.port = port
  }

  start(): Promise<void> {
    if (this.server) return Promise.resolve()
    this.server = createServer((request, response) => {
      const url = new URL(request.url ?? '/', 'http://remote')
      this.requests.push(url.pathname)

      setTimeout(() => {
        const file = path.join(this.root, decodeURIComponent(url.pathname))
        if (
          !file.startsWith(this.root) ||
          !existsSync(file) ||
          !statSync(file).isFile()
        ) {
          response.writeHead(404).end()
          return
        }
        // Compressed like a CDN would, so transfer sizes compare fairly with
        // the host, whose server compresses too.
        const gzip = /\bgzip\b/.test(request.headers['accept-encoding'] ?? '')
        const body = readFileSync(file)
        response.writeHead(200, {
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'no-cache',
          'Content-Type':
            TYPES[path.extname(file)] ?? 'application/octet-stream',
          ...(gzip && { 'Content-Encoding': 'gzip' }),
        })
        response.end(gzip ? gzipSync(body) : body)
      }, this.delayMs)
    })
    return new Promise((resolve, reject) => {
      this.server?.once('error', reject)
      this.server?.listen(this.port, resolve)
    })
  }

  stop(): Promise<void> {
    const server = this.server
    this.server = undefined
    if (!server) return Promise.resolve()
    server.closeAllConnections()
    return new Promise((resolve) => server.close(() => resolve()))
  }
}
