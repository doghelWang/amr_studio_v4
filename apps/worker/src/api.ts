/**
 * AMR Studio Worker: serves the web app and stores projects.
 * The browser decodes, edits, validates and encodes by itself, so the server only keeps `.cmodel` files.
 * Every upload has its container checked first (zip, file description, MD5s), so nothing that is not a
 * cmodel is stored. The protobuf payload is not decoded here: the Workers runtime forbids the run-time
 * code generation protobufjs relies on, and the server has no need to look inside.
 */
import { readContainer, CmodelError } from '@amr/core/container';
import { english } from '@amr/core/messages';

export interface KV {
  get(key: string, type: 'arrayBuffer'): Promise<ArrayBuffer | null>;
  put(key: string, value: ArrayBuffer | string, options?: { metadata?: unknown }): Promise<void>;
  delete(key: string): Promise<void>;
  list(options?: { prefix?: string; cursor?: string }): Promise<{ keys: { name: string; metadata?: unknown }[]; list_complete: boolean; cursor?: string }>;
}
export interface Env {
  AMR_PROJECTS: KV;
  ASSETS?: { fetch(request: Request): Promise<Response> };
  CF_VERSION_METADATA?: { id: string; tag?: string; timestamp?: string };
  /** Secret that enables the remote MCP endpoint (/mcp). */
  AMR_MCP_TOKEN?: string;
  /**
   * Secret the project API (/api/v1/projects*) requires, as `Authorization: Bearer <token>`. Without it the API uses
   * AMR_MCP_TOKEN: once remote MCP is on, the models it saves into project storage must not be open to anyone.
   * With neither secret set the API is open (a single-user deployment behind Cloudflare Access, or a demo).
   */
  AMR_API_TOKEN?: string;
}

/** Constant-time comparison of a presented token with the configured one. */
export function tokenOk(presented: string | null | undefined, expected: string): boolean {
  if (!presented) return false;
  const a = new TextEncoder().encode(presented), b = new TextEncoder().encode(expected);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a[i % a.length] ?? 0) ^ (b[i % b.length] ?? 0);
  return diff === 0;
}
export const bearer = (request: Request): string | null => request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? null;

/** Called after a project is stored, so other parts of the Worker can follow (the MCP workspace). */
export type OnSaved = (name: string, bytes: Uint8Array) => Promise<void>;

export const VERSION = '5.5.1';
const PREFIX = 'cmodel:';
const MAX_BYTES = 20 * 1024 * 1024;
const NAME = /^[\p{L}\p{N}][\p{L}\p{N} ._()\-]{0,79}$/u;

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
export const fail = (status: number, error: string, detail?: string): Response => json({ error, detail }, status);

interface Meta { modules?: number; bytes: number; savedAt: string }

export async function handleApi(request: Request, env: Env, onSaved?: OnSaved): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '');
  const method = request.method;

  if (path === '/api/v1/system/version' && method === 'GET') {
    return json({ version: VERSION, runtime: 'cloudflare-worker', deployment: env.CF_VERSION_METADATA?.id ?? null });
  }

  if (path === '/api/v1/projects' || path.startsWith('/api/v1/projects/')) {
    const required = env.AMR_API_TOKEN ?? env.AMR_MCP_TOKEN;
    if (required && !tokenOk(bearer(request), required)) return fail(401, 'unauthorized', 'This project storage needs an access token');
  }

  if (path === '/api/v1/projects' && method === 'GET') {
    const items: ({ name: string } & Partial<Meta>)[] = [];
    let cursor: string | undefined;
    do {
      const page = await env.AMR_PROJECTS.list({ prefix: PREFIX, cursor });
      for (const k of page.keys) items.push({ name: k.name.slice(PREFIX.length), ...((k.metadata as Meta | undefined) ?? {}) });
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
    items.sort((a, b) => (b.savedAt ?? '').localeCompare(a.savedAt ?? ''));
    return json({ projects: items });
  }

  const m = /^\/api\/v1\/projects\/([^/]+)$/.exec(path);
  if (m) {
    let name: string;
    try {
      name = decodeURIComponent(m[1]);
    } catch {
      return fail(400, 'bad_name', 'The project name is not valid URL encoding');
    }
    if (!NAME.test(name)) return fail(400, 'bad_name', 'Use letters, digits, spaces and . _ - ( ), at most 80 characters');
    const key = PREFIX + name;

    if (method === 'GET') {
      const data = await env.AMR_PROJECTS.get(key, 'arrayBuffer');
      if (!data) return fail(404, 'not_found', `No project named "${name}"`);
      return new Response(data, { headers: { 'content-type': 'application/octet-stream', 'cache-control': 'no-store' } });
    }
    if (method === 'PUT') {
      const data = await request.arrayBuffer();
      if (data.byteLength === 0) return fail(400, 'empty', 'The request has no body');
      if (data.byteLength > MAX_BYTES) return fail(413, 'too_large', `A project may be at most ${MAX_BYTES / 1024 / 1024} MB`);
      try {
        const { issues } = readContainer(new Uint8Array(data));
        if (issues.length) return fail(422, 'not_a_cmodel', english(issues[0]));
      } catch (err) {
        if (err instanceof CmodelError) return fail(422, 'not_a_cmodel', err.message);
        throw err;
      }
      // The module count is supplied by the client, which has already decoded the model.
      const count = Number(request.headers.get('x-amr-modules'));
      const meta: Meta = { modules: Number.isInteger(count) && count >= 0 ? count : undefined, bytes: data.byteLength, savedAt: new Date().toISOString() };
      await env.AMR_PROJECTS.put(key, data, { metadata: meta });
      await onSaved?.(name, new Uint8Array(data));
      return json({ name, ...meta });
    }
    if (method === 'DELETE') {
      await env.AMR_PROJECTS.delete(key);
      return json({ name, deleted: true });
    }
    return fail(405, 'method_not_allowed', `${method} is not supported on a project`);
  }

  return fail(404, 'not_found', `No API route ${method} ${path}`);
}
