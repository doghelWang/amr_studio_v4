#!/usr/bin/env node
/**
 * AMR Studio MCP server over stdio.
 *   amr-mcp [--workspace <dir>]        (or AMR_WORKSPACE; default ~/AMRStudio)
 * Bundled builds also load the reference models and web UI shipped next to the bundle.
 */
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createServer, SERVER_VERSION } from './server.js';
import { Workspace } from './workspace.js';
import { defaultRoot, FsStore, nodeHost } from './node-host.js';
import { startStudio, type Studio } from './studio.js';

const arg = (name: string) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
};

const here = dirname(fileURLToPath(import.meta.url));
const shipped = join(here, 'references');
const references = existsSync(shipped) ? readdirSync(shipped).filter((f) => f.endsWith('.cmodel')).map((f) => join(shipped, f)) : [];
// bundled: web UI next to the bundle; from source: the repo's build output
const webDir = [join(here, 'web'), join(here, '../../../apps/web/.cloudflare/output/v0/workers/default/assets')].find((d) => existsSync(join(d, 'index.html')));

const ws = new Workspace(new FsStore(defaultRoot(arg('--workspace'))), nodeHost(references));
await ws.init();
let studio: Studio | null = null;
const server = createServer(ws, {
  runtime: 'local',
  studioUrl: webDir ? async (model) => { studio ??= await startStudio(ws, webDir); return `${studio.url}?model=${encodeURIComponent(model)}`; } : undefined,
});
await server.connect(new StdioServerTransport());
// stdout carries the protocol; diagnostics go to stderr
console.error(`amr-studio MCP ${SERVER_VERSION} ready · workspace ${ws.root} · ${ws.catalog.references.length} reference model(s)`);
