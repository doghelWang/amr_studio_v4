/**
 * The workspace: models, their revisions, provenance and specs, and reference models.
 *
 *   models/<name>/<name>.cmodel     current revision
 *   models/<name>/spec.yaml         the spec it was built from (when built from one)
 *   models/<name>/provenance.json   origin of values: spec | assumed | derived | edit (absent = template)
 *   models/<name>/history/NNNN.cmodel + NNNN.json + journal.jsonl   every revision (bytes, provenance, spec), with the tool call that made it
 *   models/<name>/report.md         written by save_model
 *   references/<name>.cmodel        vendor models used as module library and as bases
 *   state/current                   the open model (so a stateless host can resume it)
 *
 * Storage is pluggable: the local disk on the Mac (store-fs.ts), Cloudflare KV in the Worker.
 * Nothing here imports Node modules.
 */
import YAML from 'yaml';
import {
  loadCatalog, modules, openCmodel, saveCmodel, validate,
  type AmrSpec, type Catalog, type Project, type Provenance,
} from '@amr/core';

export interface Store {
  read(path: string): Promise<Uint8Array | null>;
  write(path: string, data: Uint8Array | string): Promise<void>;
  /** Names directly under a folder ("models/" → model names, "references/" → file names). */
  list(dir: string): Promise<string[]>;
  remove(path: string): Promise<void>;
  /** Where a path lives, for messages ("/Users/…/AMRStudio/models/x/x.cmodel", "kv:models/x/x.cmodel"). */
  where(path: string): string;
  /** Last change time of a file, when the store knows it. */
  changed?(path: string): Promise<string | undefined>;
}

/** Host-specific capabilities. */
export interface Host {
  /** Read a model from outside the workspace (a file path on the Mac; a saved project in the Worker). */
  readExternal?(ref: string): Promise<{ name: string; bytes: Uint8Array; where: string } | null>;
  /** Write a copy outside the workspace; returns where it went. */
  exportTo?(name: string, bytes: Uint8Array, target: string): Promise<string>;
  /** Called after every revision (the Worker mirrors models into its project list). */
  onCommit?(name: string, bytes: Uint8Array): Promise<void>;
  /** Built-in reference models. */
  references?: { name: string; bytes: Uint8Array }[];
}

export interface Revision { rev: number; at: string; tool: string; summary: string }
interface Current { name: string; project: Project; provenance: Provenance; spec?: AmrSpec }

const NAME = /^[\p{L}\p{N}][\p{L}\p{N} ._()\-]{0,79}$/u;
const enc = new TextEncoder();
const dec = new TextDecoder();
const pad = (n: number) => String(n).padStart(4, '0');

export class Workspace {
  catalog!: Catalog;
  current: Current | null = null;

  constructor(readonly store: Store, readonly host: Host = {}) {}

  async init(): Promise<void> {
    this.catalog = await loadCatalog();
    await this.loadReferences();
  }

  get root(): string {
    return this.store.where('');
  }

  async loadReferences(): Promise<string[]> {
    const loaded: string[] = [];
    for (const r of this.host.references ?? []) {
      try { this.catalog.addReference(r.name, r.bytes); loaded.push(r.name); } catch { /* skipped; list_references shows what loaded */ }
    }
    for (const f of (await this.store.list('references/')).filter((x) => x.toLowerCase().endsWith('.cmodel'))) {
      const bytes = await this.store.read(`references/${f}`);
      const name = f.replace(/\.cmodel$/i, '');
      try { if (bytes) { this.catalog.addReference(name, bytes); loaded.push(name); } } catch { /* skipped */ }
    }
    return loaded;
  }

  static checkName(name: string): string {
    if (!NAME.test(name)) throw new Error(`"${name}" is not a valid model name (letters, digits, space . _ - ( ), up to 80)`);
    return name;
  }
  file(name: string, rel = `${name}.cmodel`): string {
    return `models/${Workspace.checkName(name)}/${rel}`;
  }

  async exists(name: string): Promise<boolean> {
    return (await this.store.read(this.file(name))) !== null;
  }

  async list(): Promise<{ name: string; modules: number; errors: number; warnings: number; revisions: number; changed?: string; hasSpec: boolean }[]> {
    const out = [];
    for (const name of await this.store.list('models/')) {
      if (!NAME.test(name)) continue;
      const bytes = await this.store.read(this.file(name));
      if (!bytes) continue;
      let mods = 0, errors = 0, warnings = 0;
      try {
        const p = openCmodel(bytes, name);
        const r = validate(p);
        mods = modules(p).length; errors = r.errors; warnings = r.warnings;
      } catch { errors = -1; }
      out.push({
        name, modules: mods, errors, warnings, revisions: (await this.history(name)).length,
        changed: await this.store.changed?.(this.file(name)), hasSpec: (await this.store.read(this.file(name, 'spec.yaml'))) !== null,
      });
    }
    return out.sort((a, b) => (b.changed ?? '').localeCompare(a.changed ?? ''));
  }

  /** Bytes of a model: workspace model, reference, built-in reference, or (through the host) an outside file. */
  async readModel(ref: string): Promise<{ name: string; bytes: Uint8Array; where: string; inWorkspace: boolean }> {
    if (NAME.test(ref)) {
      const ws = await this.store.read(this.file(ref));
      if (ws) return { name: ref, bytes: ws, where: this.store.where(this.file(ref)), inWorkspace: true };
      const refBytes = this.catalog.reference(ref) ?? (await this.store.read(`references/${ref}.cmodel`));
      if (refBytes) return { name: ref, bytes: refBytes, where: `reference ${ref}`, inWorkspace: false };
    }
    const ext = await this.host.readExternal?.(ref);
    if (ext) return { ...ext, inWorkspace: false };
    throw new Error(`"${ref}" is not a model in the workspace, a reference${this.host.readExternal ? ', or an existing file' : ''}`);
  }

  /** Open a workspace model; anything else is imported as a new workspace model (the source is never written). */
  async open(ref: string, asName?: string): Promise<{ name: string; imported: boolean }> {
    const src = await this.readModel(ref);
    const name = Workspace.checkName(asName ?? src.name.replace(/\.cmodel$/i, ''));
    const project = openCmodel(src.bytes, name);
    const imported = !src.inWorkspace || (asName !== undefined && asName !== src.name);
    if (imported && (await this.exists(name))) throw new Error(`A model named "${name}" already exists in the workspace; open it by name or choose another name`);
    const prov = await this.store.read(this.file(name, 'provenance.json'));
    const spec = imported ? null : await this.store.read(this.file(name, 'spec.yaml'));
    this.current = { name, project, provenance: prov && !imported ? JSON.parse(dec.decode(prov)) : {}, spec: spec ? (YAML.parse(dec.decode(spec)) as AmrSpec) : undefined };
    if (imported) await this.commit('open_model', `imported from ${src.where}`);
    else await this.store.write('state/current', name);
    return { name, imported };
  }

  /** The open model; a stateless host resumes it from state/current. */
  async require(): Promise<Current> {
    if (this.current) return this.current;
    const ptr = await this.store.read('state/current');
    if (ptr) {
      const name = dec.decode(ptr);
      if (await this.exists(name)) {
        await this.open(name);
        return this.current!;
      }
    }
    throw new Error('No model is open. Use open_model, new_model or apply_spec first.');
  }

  /** Write the current state as a new revision and as the working file. */
  async commit(tool: string, summary: string): Promise<Revision> {
    const c = await this.require();
    const bytes = saveCmodel(c.project);
    const hist = await this.history(c.name);
    const rev = (hist.at(-1)?.rev ?? 0) + 1;
    await this.store.write(this.file(c.name, `history/${pad(rev)}.cmodel`), bytes);
    // what undo needs besides the bytes: where each value came from, and the spec that built this revision
    await this.store.write(this.file(c.name, `history/${pad(rev)}.json`), JSON.stringify({ provenance: c.provenance, spec: c.spec ?? null }));
    await this.store.write(this.file(c.name), bytes);
    await this.store.write(this.file(c.name, 'provenance.json'), JSON.stringify(c.provenance, null, 1));
    if (c.spec) await this.store.write(this.file(c.name, 'spec.yaml'), YAML.stringify(c.spec, { lineWidth: 0 }));
    const r: Revision = { rev, at: new Date().toISOString(), tool, summary };
    await this.store.write(this.file(c.name, 'history/journal.jsonl'), [...hist, r].map((x) => JSON.stringify(x)).join('\n') + '\n');
    await this.store.write('state/current', c.name);
    await this.host.onCommit?.(c.name, bytes);
    return r;
  }

  async history(name: string): Promise<Revision[]> {
    const b = await this.store.read(this.file(name, 'history/journal.jsonl'));
    return b ? dec.decode(b).split('\n').filter(Boolean).map((l) => JSON.parse(l) as Revision) : [];
  }

  /** Go back to the previous revision (its bytes exactly); the undo itself is recorded as a new revision. */
  async undo(): Promise<Revision> {
    const c = await this.require();
    const hist = await this.history(c.name);
    if (hist.length < 2) throw new Error('Nothing to undo');
    const prev = hist[hist.length - 2];
    const bytes = await this.store.read(this.file(c.name, `history/${pad(prev.rev)}.cmodel`));
    if (!bytes) throw new Error(`Revision ${prev.rev} is missing`);
    c.project = openCmodel(bytes, c.name);
    // revisions written before 5.5.1 have no such file: their provenance and spec stay as they are
    const meta = await this.store.read(this.file(c.name, `history/${pad(prev.rev)}.json`));
    if (meta) {
      const m = JSON.parse(dec.decode(meta)) as { provenance: Provenance; spec: AmrSpec | null };
      c.provenance = m.provenance;
      c.spec = m.spec ?? undefined;
    }
    return this.commit('undo', `back to revision ${prev.rev} (${prev.tool}: ${prev.summary})`);
  }

  /**
   * A model saved from the web UI becomes a new revision. Web edits are not spec operations, so a stored
   * spec no longer describes the model: it is kept as spec.before-studio.yaml and dropped from the model.
   */
  async storeFromStudio(name: string, project: Project): Promise<Revision> {
    const previous = this.current;
    const same = previous?.name === name;
    const prov = await this.store.read(this.file(name, 'provenance.json'));
    const provenance: Provenance = same ? previous!.provenance : prov ? JSON.parse(dec.decode(prov)) : {};
    const spec = await this.store.read(this.file(name, 'spec.yaml'));
    if (spec) {
      await this.store.write(this.file(name, 'spec.before-studio.yaml'), spec);
      await this.store.remove(this.file(name, 'spec.yaml'));
    }
    this.current = { name, project, provenance };
    const rev = await this.commit('studio', 'saved from the AMR Studio web UI');
    if (!same && previous) {
      this.current = previous;
      await this.store.write('state/current', previous.name);
    }
    return rev;
  }

  async writeText(name: string, rel: string, text: string): Promise<string> {
    await this.store.write(this.file(name, rel), enc.encode(text));
    return this.store.where(this.file(name, rel));
  }

  async addReference(name: string, bytes: Uint8Array): Promise<void> {
    Workspace.checkName(name);
    openCmodel(bytes, name);
    if ((await this.store.read(`references/${name}.cmodel`)) || this.catalog.reference(name)) throw new Error(`A reference named "${name}" already exists`);
    await this.store.write(`references/${name}.cmodel`, bytes);
    this.catalog.addReference(name, bytes);
  }

  async exportTo(target: string): Promise<string> {
    if (!this.host.exportTo) throw new Error('Exporting outside the workspace is not available here; download the model instead.');
    const c = await this.require();
    const bytes = await this.store.read(this.file(c.name));
    return this.host.exportTo(c.name, bytes!, target);
  }
}
