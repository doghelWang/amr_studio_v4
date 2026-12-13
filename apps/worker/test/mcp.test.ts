import { readFileSync } from 'node:fs';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { describe, expect, it } from 'vitest';
import worker from '../src/worker';
import type { Env, KV } from '../src/api';

function memoryKv(): KV {
  const store = new Map<string, { value: ArrayBuffer; metadata?: unknown }>();
  return {
    async get(key) { return store.get(key)?.value ?? null; },
    async put(key, value, options) { store.set(key, { value: typeof value === 'string' ? (new TextEncoder().encode(value).buffer as ArrayBuffer) : value, metadata: options?.metadata }); },
    async delete(key) { store.delete(key); },
    async list(options) { return { keys: [...store].filter(([k]) => k.startsWith(options?.prefix ?? '')).map(([name, v]) => ({ name, metadata: v.metadata })), list_complete: true }; },
  };
}

const TOKEN = 'test-token-0123456789';
async function connect(env: Env, url = 'https://amr.example/mcp', headers: Record<string, string> = { authorization: `Bearer ${TOKEN}` }) {
  const transport = new StreamableHTTPClientTransport(new URL(url), {
    requestInit: { headers },
    fetch: (input, init) => worker.fetch(new Request(input as string, init as RequestInit), env),
  });
  const client = new Client({ name: 'remote-test', version: '1' });
  await client.connect(transport);
  const call = async (name: string, args: Record<string, unknown> = {}) => {
    const r = (await client.callTool({ name, arguments: args })) as { isError?: boolean; content: { text: string }[] };
    if (r.isError) throw new Error(r.content[0].text);
    const t = r.content[0].text, i = t.indexOf('\n');
    return [i < 0 ? t : t.slice(0, i), i < 0 ? undefined : JSON.parse(t.slice(i + 1))] as [string, any];
  };
  return { client, call };
}

describe('remote MCP endpoint', () => {
  it('is off without the secret and refuses a wrong token', async () => {
    const off = await worker.fetch(new Request('https://x/mcp', { method: 'POST', body: '{}' }), { AMR_PROJECTS: memoryKv() });
    expect(off.status).toBe(503);
    const env: Env = { AMR_PROJECTS: memoryKv(), AMR_MCP_TOKEN: TOKEN };
    for (const req of [
      new Request('https://x/mcp', { method: 'POST', body: '{}' }),
      new Request('https://x/mcp', { method: 'POST', body: '{}', headers: { authorization: 'Bearer nope' } }),
      new Request('https://x/mcp/nope', { method: 'POST', body: '{}' }),
    ]) expect((await worker.fetch(req, env)).status).toBe(401);
  });

  it('a stateless session: upload through the web API, reference it, build, resume, studio sees it', async () => {
    const kv = memoryKv();
    const env: Env = { AMR_PROJECTS: kv, AMR_MCP_TOKEN: TOKEN };
    // the user saves a vendor model through the web UI's API; with remote MCP on, storage needs the token too
    const auth = { authorization: `Bearer ${TOKEN}` };
    expect((await worker.fetch(new Request('https://amr.example/api/v1/projects/mq-q3', { method: 'PUT', body: readFileSync('fixtures/mq-q3.cmodel') }), env)).status).toBe(401);
    expect((await worker.fetch(new Request('https://amr.example/api/v1/projects'), env)).status).toBe(401);
    const put = await worker.fetch(new Request('https://amr.example/api/v1/projects/mq-q3', { method: 'PUT', body: readFileSync('fixtures/mq-q3.cmodel'), headers: auth }), env);
    expect(put.status).toBe(200);

    const { call, client } = await connect(env, `https://amr.example/mcp/${TOKEN}`, {}); // token in the URL
    expect((await client.listTools()).tools.length).toBe(25);
    await call('add_reference', { path: 'mq-q3' });
    const [, refs] = await call('list_references');
    expect(refs).toEqual([{ name: 'mq-q3', modules: 31 }]);
    const [, built] = await call('apply_spec', { spec: {
      amr: 'REMOTE-1', base: 'mq-q3', clear: true,
      modules: [{ template: 'mq-q3::MainController' }, { template: 'mq-q3::laser-Front', pose: { x: 400, y: 0, yaw: 0 } }],
      links: [['MainController.ETH_2', 'laser-Front.ETH_1']],
    } });
    expect(built.modules).toBe(2);
    await client.close();

    // a new connection (new request, new server instance) resumes the open model
    const second = await connect(env);
    const [title, d] = await second.call('describe_model');
    expect(title).toContain('REMOTE-1');
    expect(title).toContain('cloudflare-worker');
    expect(d.summary.modules).toBe(2);
    const [open] = await second.call('open_in_studio');
    expect(open).toBe('Open https://amr.example/?model=REMOTE-1');
    // the model is in the web UI's project list
    const list = (await (await worker.fetch(new Request('https://amr.example/api/v1/projects', { headers: auth }), env)).json()) as { projects: { name: string; modules: number }[] };
    expect(list.projects.find((p) => p.name === 'REMOTE-1')).toMatchObject({ modules: 2 });
    // a save from the web UI becomes a revision in the workspace
    const bytes = new Uint8Array(await (await worker.fetch(new Request('https://amr.example/api/v1/projects/REMOTE-1', { headers: auth }), env)).arrayBuffer());
    expect((await worker.fetch(new Request('https://amr.example/api/v1/projects/REMOTE-1', { method: 'PUT', body: bytes, headers: auth }), env)).status).toBe(200);
    const [, hist] = await second.call('history');
    expect(hist.map((h: { tool: string }) => h.tool)).toEqual(['apply_spec', 'studio']);
    // tools that need the Mac's file system say so
    await expect(second.call('export_model', { path: '/tmp/x.cmodel' })).rejects.toThrow(/not available here/);
    await second.client.close();
  });
});
