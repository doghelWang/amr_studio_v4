/**
 * The workspace on disk (default ~/AMRStudio):
 *
 *   models/<name>/<name>.cmodel     current revision
 *   models/<name>/spec.yaml         the spec it was built from (when built from one)
 *   models/<name>/provenance.json   origin of values: spec | assumed | derived | edit (absent = template)
 *   models/<name>/history/NNNN.cmodel + journal.jsonl   every revision, with the tool call that made it
 *   models/<name>/report.md         written by save_model
 *   references/*.cmodel             vendor models used as module library and as bases
 *
 * Files outside the workspace are only ever read.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync, copyFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, resolve } from 'node:path';
import YAML from 'yaml';
import {
  loadCatalog, modules, openCmodel, saveCmodel, validate,
  type AmrSpec, type Catalog, type Project, type Provenance,
} from '@amr/core';

export interface Revision { rev: number; at: string; tool: string; summary: string }

export class Workspace {
  readonly root: string;
  catalog!: Catalog;
  current: { name: string; project: Project; provenance: Provenance; spec?: AmrSpec } | null = null;

  constructor(root?: string, private readonly builtinReferences: string[] = []) {
    this.root = resolve(expandHome(root || process.env.AMR_WORKSPACE || join(homedir(), 'AMRStudio')));
  }

  async init(): Promise<void> {
    mkdirSync(join(this.root, 'models'), { recursive: true });
    mkdirSync(join(this.root, 'references'), { recursive: true });
    this.catalog = await loadCatalog();
    this.loadReferences();
  }

  /** (Re)load reference models: the workspace's references folder plus any bundled ones. */
  loadReferences(): string[] {
    const files = [
      ...this.builtinReferences,
      ...readdirSync(join(this.root, 'references')).filter((f) => f.toLowerCase().endsWith('.cmodel')).map((f) => join(this.root, 'references', f)),
    ];
    const loaded: string[] = [];
    for (const f of files) {
      try {
        this.catalog.addReference(basename(f).replace(/\.cmodel$/i, ''), new Uint8Array(readFileSync(f)));
        loaded.push(basename(f));
      } catch { /* an unreadable file is skipped; list_references reports what loaded */ }
    }
    return loaded;
  }

  modelDir(name: string): string {
    if (!/^[\p{L}\p{N}][\p{L}\p{N} ._()\-]{0,79}$/u.test(name)) throw new Error(`"${name}" is not a valid model name (letters, digits, space . _ - ( ), up to 80)`);
    return join(this.root, 'models', name);
  }

  list(): { name: string; modules: number; errors: number; warnings: number; revisions: number; changed: string; hasSpec: boolean }[] {
    const dir = join(this.root, 'models');
    return readdirSync(dir).filter((n) => existsSync(join(dir, n, `${n}.cmodel`))).map((name) => {
      const file = join(dir, name, `${name}.cmodel`);
      let mods = 0, errors = 0, warnings = 0;
      try {
        const p = openCmodel(new Uint8Array(readFileSync(file)), name);
        const r = validate(p);
        mods = modules(p).length; errors = r.errors; warnings = r.warnings;
      } catch { errors = -1; }
      return { name, modules: mods, errors, warnings, revisions: this.history(name).length, changed: statSync(file).mtime.toISOString(), hasSpec: existsSync(join(dir, name, 'spec.yaml')) };
    }).sort((a, b) => b.changed.localeCompare(a.changed));
  }

  /** Resolve a model reference: workspace model name, reference name, or a file path. */
  resolveFile(ref: string): string {
    const asModel = join(this.root, 'models', ref, `${ref}.cmodel`);
    if (existsSync(asModel)) return asModel;
    const asRef = join(this.root, 'references', ref.endsWith('.cmodel') ? ref : `${ref}.cmodel`);
    if (existsSync(asRef)) return asRef;
    const builtin = this.builtinReferences.find((f) => basename(f, '.cmodel') === ref);
    if (builtin) return builtin;
    const path = resolve(expandHome(ref));
    if (existsSync(path)) return path;
    throw new Error(`"${ref}" is not a model in the workspace, a reference, or an existing file`);
  }

  readBytes(ref: string): Uint8Array {
    return new Uint8Array(readFileSync(this.resolveFile(ref)));
  }

  /** Open a workspace model; a file from elsewhere is imported as a new model (the original is never written). */
  open(ref: string, asName?: string): { name: string; imported: boolean } {
    const file = this.resolveFile(ref);
    const inWorkspace = file.startsWith(join(this.root, 'models') + '/');
    const name = asName ?? (inWorkspace ? basename(dirname(file)) : basename(file).replace(/\.cmodel$/i, ''));
    const project = openCmodel(new Uint8Array(readFileSync(file)), name);
    const dir = this.modelDir(name);
    let imported = false;
    if (!inWorkspace || asName) {
      if (existsSync(join(dir, `${name}.cmodel`))) throw new Error(`A model named "${name}" already exists in the workspace; open it by name or choose another name`);
      mkdirSync(join(dir, 'history'), { recursive: true });
      imported = true;
    }
    const provenance = readJson<Provenance>(join(dir, 'provenance.json')) ?? {};
    const specFile = join(dir, 'spec.yaml');
    const spec = existsSync(specFile) ? (YAML.parse(readFileSync(specFile, 'utf8')) as AmrSpec) : undefined;
    this.current = { name, project, provenance, spec };
    if (imported) this.commit('open_model', `imported from ${file}`);
    return { name, imported };
  }

  require(): NonNullable<Workspace['current']> {
    if (!this.current) throw new Error('No model is open. Use open_model, new_model or apply_spec first.');
    return this.current;
  }

  /** Write the current state as a new revision and as the working file. */
  commit(tool: string, summary: string): Revision {
    const c = this.require();
    const dir = this.modelDir(c.name);
    mkdirSync(join(dir, 'history'), { recursive: true });
    const bytes = saveCmodel(c.project);
    const rev = this.history(c.name).length + 1;
    writeFileSync(join(dir, 'history', `${String(rev).padStart(4, '0')}.cmodel`), bytes);
    writeFileSync(join(dir, `${c.name}.cmodel`), bytes);
    writeFileSync(join(dir, 'provenance.json'), JSON.stringify(c.provenance, null, 1));
    if (c.spec) writeFileSync(join(dir, 'spec.yaml'), YAML.stringify(c.spec, { lineWidth: 0 }));
    const r: Revision = { rev, at: new Date().toISOString(), tool, summary };
    writeFileSync(join(dir, 'history', 'journal.jsonl'), JSON.stringify(r) + '\n', { flag: 'a' });
    return r;
  }

  history(name: string): Revision[] {
    const f = join(this.root, 'models', name, 'history', 'journal.jsonl');
    if (!existsSync(f)) return [];
    return readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l) as Revision);
  }

  /** Go back to the previous revision (its bytes exactly); the undo itself is recorded as a new revision. */
  undo(): Revision {
    const c = this.require();
    const hist = this.history(c.name);
    if (hist.length < 2) throw new Error('Nothing to undo');
    const prev = hist[hist.length - 2];
    const bytes = new Uint8Array(readFileSync(join(this.modelDir(c.name), 'history', `${String(prev.rev).padStart(4, '0')}.cmodel`)));
    c.project = openCmodel(bytes, c.name);
    return this.commit('undo', `back to revision ${prev.rev} (${prev.tool}: ${prev.summary})`);
  }

  /**
   * A model saved from the web UI becomes a new revision. Web edits are not spec operations, so a stored
   * spec no longer describes the model: it is kept as spec.before-studio.yaml and dropped from the model.
   */
  storeFromStudio(name: string, project: Project): Revision {
    const previous = this.current;
    const dir = this.modelDir(name);
    mkdirSync(join(dir, 'history'), { recursive: true });
    const same = previous?.name === name;
    const provenance = same ? previous!.provenance : readJson<Provenance>(join(dir, 'provenance.json')) ?? {};
    if (existsSync(join(dir, 'spec.yaml'))) renameSync(join(dir, 'spec.yaml'), join(dir, 'spec.before-studio.yaml'));
    this.current = { name, project, provenance };
    const rev = this.commit('studio', 'saved from the AMR Studio web UI');
    if (!same && previous) this.current = previous;
    return rev;
  }

  writeText(name: string, file: string, text: string): string {
    const path = join(this.modelDir(name), file);
    writeFileSync(path, text);
    return path;
  }

  /** Copy the current file to a path outside the workspace (never overwrites). */
  exportTo(target: string): string {
    const c = this.require();
    let path = resolve(expandHome(target));
    if (existsSync(path) && statSync(path).isDirectory()) path = join(path, `${c.name}.cmodel`);
    if (existsSync(path)) throw new Error(`${path} already exists; choose another name`);
    mkdirSync(dirname(path), { recursive: true });
    copyFileSync(join(this.modelDir(c.name), `${c.name}.cmodel`), path);
    return path;
  }
}

export function expandHome(p: string): string {
  return p.startsWith('~') ? join(homedir(), p.slice(1)) : isAbsolute(p) ? p : p;
}
function readJson<T>(f: string): T | undefined {
  try {
    return JSON.parse(readFileSync(f, 'utf8')) as T;
  } catch {
    return undefined;
  }
}
