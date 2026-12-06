/**
 * Local AMR Studio viewer: serves the web UI and the project API from the workspace, on 127.0.0.1 only.
 * The API is the same one the Cloudflare Worker offers, so the web app needs no changes:
 *   GET /api/v1/projects            workspace models
 *   GET /api/v1/projects/:name      the model's current .cmodel
 *   PUT /api/v1/projects/:name      a new revision of that model (or a new model)
 * Deleting is not offered here: workspace models are only removed by hand.
 */
import { createServer, type Server } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { modules, openCmodel } from '@amr/core';
import type { Workspace } from './workspace.js';
import { SERVER_VERSION } from './version.js';

const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };

export interface Studio { url: string; close(): Promise<void> }

export async function startStudio(ws: Workspace, webDir: string, port = 4280): Promise<Studio> {
  if (!existsSync(join(webDir, 'index.html'))) throw new Error(`The web UI is not available at ${webDir} (build it with npm run build)`);
  const json = (res: import('node:http').ServerResponse, status: number, body: unknown) => {
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    res.end(JSON.stringify(body));
  };
  const server: Server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const path = decodeURIComponent(url.pathname);
    if (path === '/api/v1/system/version') return json(res, 200, { version: SERVER_VERSION, runtime: 'local-studio', workspace: ws.root });
    if (path === '/api/v1/projects' && req.method === 'GET') {
      void ws.list().then((l) => json(res, 200, { projects: l.map((m) => ({ name: m.name, modules: m.modules, savedAt: m.changed })) }));
      return;
    }
    const m = /^\/api\/v1\/projects\/([^/]+)$/.exec(path);
    if (m) {
      const name = m[1];
      if (req.method === 'GET') {
        void (async () => {
          let bytes: Uint8Array | null = null;
          try { bytes = await ws.store.read(ws.file(name)); } catch { /* invalid name */ }
          if (!bytes) return json(res, 404, { error: 'not_found', detail: `No model named "${name}"` });
          res.writeHead(200, { 'content-type': 'application/octet-stream', 'cache-control': 'no-store' });
          res.end(bytes);
        })();
        return;
      }
      if (req.method === 'PUT') {
        const chunks: Buffer[] = [];
        req.on('data', (c: Buffer) => chunks.push(c));
        req.on('end', async () => {
          try {
            const body = Buffer.concat(chunks);
            const project = openCmodel(new Uint8Array(body), name);
            await ws.storeFromStudio(name, project);
            json(res, 200, { name, modules: modules(project).length, bytes: body.length, savedAt: new Date().toISOString() });
          } catch (err) {
            json(res, 422, { error: 'not_a_cmodel', detail: (err as Error).message });
          }
        });
        return;
      }
      return json(res, 405, { error: 'method_not_allowed', detail: `${req.method} is not offered by the local studio` });
    }
    if (path.startsWith('/api/')) return json(res, 404, { error: 'not_found', detail: path });
    // static files, single-page fallback
    let file = normalize(join(webDir, path));
    if (!file.startsWith(webDir) || !existsSync(file) || statSync(file).isDirectory()) file = join(webDir, 'index.html');
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  for (let p = port; p < port + 20; p++) {
    const ok = await new Promise<boolean>((resolve) => {
      server.once('error', () => resolve(false));
      server.listen(p, '127.0.0.1', () => resolve(true));
    });
    if (ok) return { url: `http://127.0.0.1:${p}/`, close: () => new Promise((r) => server.close(() => r())) };
  }
  throw new Error(`No free port between ${port} and ${port + 19}`);
}
