#!/usr/bin/env node
/**
 * AMR Studio MCP server over stdio.
 *   amr-mcp [--workspace <dir>]        (or AMR_WORKSPACE; default ~/AMRStudio)
 * Bundled builds also load the reference models shipped next to the bundle (references/*.cmodel).
 */
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createServer } from './server.js';

const arg = (name: string) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
};

const here = dirname(fileURLToPath(import.meta.url));
const shipped = join(here, 'references');
const builtinReferences = existsSync(shipped) ? readdirSync(shipped).filter((f) => f.endsWith('.cmodel')).map((f) => join(shipped, f)) : [];

// bundled: web UI next to the bundle; from source: the repo's build output
const webDir = [join(here, 'web'), join(here, '../../../apps/web/.cloudflare/output/v0/workers/default/assets'), join(here, '../../../apps/web/dist')].find((d) => existsSync(join(d, 'index.html')));
const { server, ws } = await createServer({ workspace: arg('--workspace'), builtinReferences, webDir });
await server.connect(new StdioServerTransport());
// stdout carries the protocol; diagnostics go to stderr
console.error(`amr-studio MCP ready · workspace ${ws.root} · ${ws.catalog.references.length} reference model(s)`);
