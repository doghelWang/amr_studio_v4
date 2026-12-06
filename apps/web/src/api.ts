/** Client for the Worker storage API. Every failure becomes an Error with the server's own explanation. */
export interface SavedProject { name: string; modules?: number; bytes?: number; savedAt?: string }

/** A failed API call: the server's error code (shown translated) and its own explanation. */
export class ApiError extends Error {
  constructor(readonly code: string, readonly status: number, detail: string) {
    super(detail);
  }
}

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
  const r = await fetch('/api/v1/projects');
  if (!r.ok) return fail(r);
  return ((await r.json()) as { projects: SavedProject[] }).projects;
}
export async function loadProject(name: string): Promise<Uint8Array> {
  const r = await fetch(`/api/v1/projects/${encodeURIComponent(name)}`);
  if (!r.ok) return fail(r);
  return new Uint8Array(await r.arrayBuffer());
}
export async function saveProject(name: string, bytes: Uint8Array, moduleCount: number): Promise<void> {
  const r = await fetch(`/api/v1/projects/${encodeURIComponent(name)}`, { method: 'PUT', body: bytes as unknown as BodyInit, headers: { 'x-amr-modules': String(moduleCount) } });
  if (!r.ok) return fail(r);
}
export async function deleteProject(name: string): Promise<void> {
  const r = await fetch(`/api/v1/projects/${encodeURIComponent(name)}`, { method: 'DELETE' });
  if (!r.ok) return fail(r);
}
