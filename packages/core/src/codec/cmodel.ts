/** Open and save a .cmodel: decode its three model files into proto messages, re-encode only what was edited, keep MD5s right. */
import { zipSync } from 'fflate';
import { CmodelError, DESC_FILE, md5Hex, readContainer, type DescDoc, type FileDescEntry } from './container';
export { CmodelError, DESC_FILE, md5Hex, readContainer, UNZIP_LIMITS, type Container, type DescDoc, type FileDescEntry } from './container';
import { decode, encode, type FileKind, type ModuleInfo, type RobotDescription } from '../proto/index';
import { english, messageOf, type Message } from '../messages';

const KIND_OF: Record<string, FileKind> = { MODEL_COMP: 'comp', MODEL_FUNC: 'func', CAPABILITY: 'abi' };
const DEFAULT_FILE: Record<FileKind, string> = { comp: 'CompDesc.model', func: 'FuncDesc.model', abi: 'AbiSet.model' };
const TYPE_OF: Record<FileKind, string> = { comp: 'MODEL_COMP', func: 'MODEL_FUNC', abi: 'CAPABILITY' };

export interface Project {
  name: string;
  /** Every zip entry with its current bytes, in original order. Unknown files are carried through untouched. */
  entries: Map<string, Uint8Array>;
  desc: FileDescEntry[];
  /** ModelFileDesc.json as read (keys besides ModelFileDesc are written back unchanged). */
  descDoc?: DescDoc;
  files: Partial<Record<FileKind, string>>;
  comp: ModuleInfo;
  func: RobotDescription;
  abi: Record<string, unknown>;
  /** Kinds whose decoded message was edited since load / last commit. */
  dirty: Set<FileKind>;
  /** Problems found while opening (MD5 mismatch, missing file), in English and as messages. */
  loadIssues: string[];
  loadMessages: Message[];
}

export function openCmodel(bytes: Uint8Array, name = 'model'): Project {
  const { zip, desc, descDoc, issues: loadMessages } = readContainer(bytes);
  const loadIssues = loadMessages.map(english);
  const entries = new Map(Object.entries(zip));
  const files: Project['files'] = {};
  for (const e of desc) {
    const kind = KIND_OF[e.type];
    if (kind && zip[e.name] && !files[kind]) files[kind] = e.name;
  }
  const load = (k: FileKind): unknown => {
    const file = files[k];
    const data = (file && zip[file]) || new Uint8Array();
    try {
      return decode(k, data);
    } catch (err) {
      throw new CmodelError('file.decode', { file: String(file), detail: messageOf(err) });
    }
  };
  return {
    name: name.replace(/\.cmodel$/i, ''),
    entries,
    desc,
    descDoc,
    files,
    comp: load('comp') as ModuleInfo,
    func: load('func') as RobotDescription,
    abi: load('abi') as Record<string, unknown>,
    dirty: new Set(),
    loadIssues,
    loadMessages,
  };
}

/** Re-encode edited files into `entries` and refresh their MD5s. Untouched files keep their original bytes. */
export function commit(p: Project): void {
  if (p.dirty.size === 0) return;
  for (const kind of p.dirty) {
    let file = p.files[kind];
    if (!file) {
      file = DEFAULT_FILE[kind];
      p.files[kind] = file;
      p.desc.push({ md5: '', name: file, type: TYPE_OF[kind], version: '' });
    }
    const bytes = encode(kind, p[kind]);
    p.entries.set(file, bytes);
    const d = p.desc.find((e) => e.name === file);
    if (d) d.md5 = md5Hex(bytes);
  }
  p.entries.set(DESC_FILE, new TextEncoder().encode(JSON.stringify({ ...(p.descDoc ?? {}), ModelFileDesc: p.desc }, null, 4) + '\n'));
  p.dirty.clear();
}

/** Timestamp written into every archive entry unless a caller asks otherwise: the same model always saves to the same bytes. */
export const ZIP_TIME = new Date('2020-01-01T00:00:00Z');

export interface SaveOptions {
  /** Timestamp written into the archive entries (default ZIP_TIME, so output is byte-stable). */
  mtime?: Date;
}
export function saveCmodel(p: Project, opts: SaveOptions = {}): Uint8Array {
  commit(p);
  const out: Record<string, Uint8Array> = {};
  for (const [k, v] of p.entries) out[k] = v;
  return zipSync(out, { level: 6, mtime: opts.mtime ?? ZIP_TIME });
}

/** Mark a decoded file as edited. Every edit operation calls this. */
export function touch(p: Project, kind: FileKind): void {
  p.dirty.add(kind);
}

/** Snapshot / restore of the decoded messages, used for undo. */
export interface Snapshot { comp: Uint8Array; func: Uint8Array; dirty: FileKind[] }
export function snapshot(p: Project): Snapshot {
  return { comp: encode('comp', p.comp), func: encode('func', p.func), dirty: [...p.dirty] };
}
export function restore(p: Project, s: Snapshot): void {
  p.comp = decode('comp', s.comp);
  p.func = decode('func', s.func);
  // Always re-encode after a restore: `entries` may hold bytes committed from a later state.
  p.dirty = new Set<FileKind>([...s.dirty, 'comp', 'func']);
}
