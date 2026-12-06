#!/usr/bin/env node
/** Entry point of the MCP server over stdio (what Claude Desktop starts from the .mcpb extension). */
/**
 * AMR Studio MCP server over stdio.
 *   amr-mcp [--workspace <dir>]        (or AMR_WORKSPACE; default ~/AMRStudio)
 * Bundled builds also load the reference models and web UI shipped next to the bundle.
 */
import { existsSync, readdirSync, statSync } from 'node:fs';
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
// bundled next to the server, or (development) the web build, whose output folder is versioned (v0, v1, …)
const devOutputs = join(here, '../../../apps/web/.cloudflare/output');
const newest = (dirs: string[]) => dirs.filter((d) => existsSync(join(d, 'index.html'))).sort((a, b) => statSync(join(b, 'index.html')).mtimeMs - statSync(join(a, 'index.html')).mtimeMs);
const webDir = [join(here, 'web'), ...newest(existsSync(devOutputs) ? readdirSync(devOutputs).map((v) => join(devOutputs, v, 'workers/default/assets')) : [])].find((d) => existsSync(join(d, 'index.html')));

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
