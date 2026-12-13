/** Client for the Worker storage API. Every failure becomes an Error with the server's own explanation. */
export interface SavedProject { name: string; modules?: number; bytes?: number; savedAt?: string }

/** A failed API call: the server's error code (shown translated) and its own explanation. */
export class ApiError extends Error {
  constructor(readonly code: string, readonly status: number, detail: string) {
    super(detail);
  }
}

/*
 * Access token for a server that protects its project storage (AMR_API_TOKEN / AMR_MCP_TOKEN on the Worker).
 * It can be handed over once in the link as #token=… (the fragment never reaches the server or its logs) and is
 * kept in this browser. The local studio and an open server need none.
 */
const TOKEN_KEY = 'amr.token';
let token: string | null = null;
try {
  token = localStorage.getItem(TOKEN_KEY);
  const fromLink = /(?:^#|&)token=([^&]+)/.exec(window.location.hash)?.[1];
  if (fromLink) {
    token = decodeURIComponent(fromLink);
    localStorage.setItem(TOKEN_KEY, token);
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }
} catch { /* no storage or no window (tests): no token */ }

export function setAccessToken(value: string): void {
  token = value.trim() || null;
  try { if (token) localStorage.setItem(TOKEN_KEY, token); else localStorage.removeItem(TOKEN_KEY); } catch { /* kept for this page only */ }
}
const auth = (headers: Record<string, string> = {}): Record<string, string> => (token ? { ...headers, authorization: `Bearer ${token}` } : headers);

async function fail(r: Response): Promise<never> {
  let detail = `${r.status} ${r.statusText}`, code = 'http';
  try {
    const j = (await r.json()) as { detail?: string; error?: string };
    detail = j.detail ?? j.error ?? detail;
    code = j.error ?? code;
  } catch { /* not JSON: keep the status text */ }
  throw new ApiError(code, r.status, detail);
}

export async function listProjects(): Promise<SavedProject[]> {
  const r = await fetch('/api/v1/projects', { headers: auth() });
  if (!r.ok) return fail(r);
  return ((await r.json()) as { projects: SavedProject[] }).projects;
}
export async function loadProject(name: string): Promise<Uint8Array> {
  const r = await fetch(`/api/v1/projects/${encodeURIComponent(name)}`, { headers: auth() });
  if (!r.ok) return fail(r);
  return new Uint8Array(await r.arrayBuffer());
}
export async function saveProject(name: string, bytes: Uint8Array, moduleCount: number): Promise<void> {
  const r = await fetch(`/api/v1/projects/${encodeURIComponent(name)}`, { method: 'PUT', body: bytes as unknown as BodyInit, headers: auth({ 'x-amr-modules': String(moduleCount) }) });
  if (!r.ok) return fail(r);
}
export async function deleteProject(name: string): Promise<void> {
  const r = await fetch(`/api/v1/projects/${encodeURIComponent(name)}`, { method: 'DELETE', headers: auth() });
  if (!r.ok) return fail(r);
}
