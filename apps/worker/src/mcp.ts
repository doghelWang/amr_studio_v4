/**
 * Remote MCP endpoint of AMR Studio (Streamable HTTP, stateless).
 *
 *   POST /mcp            Authorization: Bearer <AMR_MCP_TOKEN>
 *   POST /mcp/<token>    for clients that cannot send headers (e.g. a claude.ai custom connector URL)
 *
 * The workspace lives in the same KV namespace under "ws:"; every revision of a model is mirrored to the
 * project list ("cmodel:<name>") so the web UI shows it, and open_in_studio returns this Worker's own address.
 * No reference models are built in: add them with add_reference from projects saved through the web UI.
 */
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { CfWorkerJsonSchemaValidator } from '@modelcontextprotocol/sdk/validation/cfworker-provider.js';
import { createServer } from '@amr/mcp/server';
import { Workspace, type Host, type Store } from '@amr/mcp/workspace';
import { modules, openCmodel } from '@amr/core';
import type { Env, KV } from './api';

const WS = 'ws:';
const PROJECT = 'cmodel:';

export class KvStore implements Store {
  constructor(private readonly kv: KV) {}
  async read(path: string) {
    const b = await this.kv.get(WS + path, 'arrayBuffer');
    return b ? new Uint8Array(b) : null;
  }
  async write(path: string, data: Uint8Array | string) {
    const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
    await this.kv.put(WS + path, bytes.slice().buffer as ArrayBuffer, { metadata: { savedAt: new Date().toISOString() } });
  }
  async list(dir: string) {
    const prefix = WS + dir.replace(/\/?$/, '/');
    const names = new Set<string>();
    let cursor: string | undefined;
    do {
      const page = await this.kv.list({ prefix, cursor });
      for (const k of page.keys) names.add(k.name.slice(prefix.length).split('/')[0]);
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
    return [...names];
  }
  async remove(path: string) {
    await this.kv.delete(WS + path);
  }
  where(path: string) {
    return `kv:${path}`;
  }
}

function workerHost(kv: KV): Host {
  return {
    async readExternal(ref) {
      const name = ref.replace(/\.cmodel$/i, '');
      const b = await kv.get(PROJECT + name, 'arrayBuffer');
      return b ? { name, bytes: new Uint8Array(b), where: `saved project ${name}` } : null;
    },
    async onCommit(name, bytes) {
      let count: number | undefined;
      try { count = modules(openCmodel(bytes, name)).length; } catch { /* count is informational */ }
      await kv.put(PROJECT + name, bytes.slice().buffer as ArrayBuffer, { metadata: { modules: count, bytes: bytes.length, savedAt: new Date().toISOString() } });
    },
  };
}

/** Constant-time comparison of the presented token with the configured one. */
function tokenOk(presented: string | null, expected: string): boolean {
  if (!presented) return false;
  const a = new TextEncoder().encode(presented), b = new TextEncoder().encode(expected);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a[i % a.length] ?? 0) ^ (b[i % b.length] ?? 0);
  return diff === 0;
}

const jsonError = (status: number, error: string, detail: string) =>
  new Response(JSON.stringify({ error, detail }), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

export async function handleMcp(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (!env.AMR_MCP_TOKEN) return jsonError(503, 'mcp_disabled', 'The MCP endpoint is off until the AMR_MCP_TOKEN secret is set');
  const fromPath = /^\/mcp\/([^/]+)$/.exec(url.pathname)?.[1];
  const fromHeader = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? null;
  if (!tokenOk(fromPath ? decodeURIComponent(fromPath) : fromHeader, env.AMR_MCP_TOKEN)) return jsonError(401, 'unauthorized', 'Missing or wrong token');

  const ws = new Workspace(new KvStore(env.AMR_PROJECTS), workerHost(env.AMR_PROJECTS));
  await ws.init();
  await ws.loadReferences();
  const server = createServer(ws, {
    runtime: 'cloudflare-worker',
    jsonSchemaValidator: new CfWorkerJsonSchemaValidator(),
    studioUrl: async (model) => `${url.origin}/?model=${encodeURIComponent(model)}`,
  });
  // stateless: one server and transport per request; the open model is resumed from the workspace
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  try {
    return await transport.handleRequest(request);
  } finally {
    void server.close();
  }
}

/** A save from the web UI of a model the MCP workspace also holds becomes a new revision there. */
export async function syncFromStudio(env: Env, name: string, bytes: Uint8Array): Promise<void> {
  const store = new KvStore(env.AMR_PROJECTS);
  if (!(await store.read(`models/${name}/${name}.cmodel`))) return;
  const ws = new Workspace(store, {});
  await ws.init();
  const previous = await store.read('state/current');
  await ws.storeFromStudio(name, openCmodel(bytes, name));
  if (previous) await store.write('state/current', previous);
}
