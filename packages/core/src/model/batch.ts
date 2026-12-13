/**
 * Batch edits: a list of operations applied all-or-nothing. Used by the MCP server, the spec compiler and the CLI.
 * Every operation names modules and ports by name ("module.port"), never by UUID.
 */
import { restore, snapshot, type Project } from '../codec/cmodel';
import type { Catalog } from '../catalog/index';
import { addFunction, removeFunction, setFunctionEnabled, setFunctionParam } from '../functions/index';
import { addTemplate, assertNameFree, EditError, link, setShape, removeModule, renameModule, setAttr, setDisabled, unlink } from './edit';
import { findModule, interfacesOf, nameOf, poseOf, uuidOf, type ModuleRef, type Scalar } from './view';
import { messageOf, type Message } from '../messages';

export type Source = 'spec' | 'assumed' | 'derived' | 'template' | 'edit';

export type Op =
  | { op: 'add'; template: string; name?: string; names?: Record<string, string>; group?: string; sys?: string }
  | { op: 'remove'; module: string }
  | { op: 'shape'; module: string; l?: number; w?: number; h?: number }
  | { op: 'copy'; module: string; name: string; pose?: Partial<Record<'x' | 'y' | 'z' | 'roll' | 'pitch' | 'yaw', number>> }
  | { op: 'rename'; module: string; to: string }
  | { op: 'enable'; module: string; enabled: boolean }
  | { op: 'set'; module: string; path: string; value: Scalar }
  | { op: 'pose'; module: string; x?: number; y?: number; z?: number; roll?: number; pitch?: number; yaw?: number; parent?: string }
  | { op: 'link'; a: string; b: string }
  | { op: 'unlink'; a: string; b: string }
  | { op: 'addFunction'; slot: string; variant: string; params?: Record<string, Scalar>; label?: string; key?: string; clone?: boolean; keep?: Set<string>; enabled?: boolean }
  | { op: 'switchFunction'; id: string; enabled: boolean }
  | { op: 'setFunction'; id: string; params: Record<string, Scalar> }
  | { op: 'removeFunction'; id: string };

/** A value written by an operation, for provenance. */
export interface Written { module?: string; path: string; value: Scalar }
export interface BatchResult { applied: number; written: Written[]; added: string[]; removed: string[]; functions: string[] }

const POSE: Record<string, string> = { x: 'locCoordX', y: 'locCoordY', z: 'locCoordZ', roll: 'locCoordROLL', pitch: 'locCoordPITCH', yaw: 'locCoordYAW' };

function mod(p: Project, name: string): ModuleRef {
  const m = findModule(p, name);
  if (!m) throw new EditError('edit.noModule', { name });
  return m;
}

/** "module.port" → interface UUID. Module names may contain dots, so the port is after the last one. */
export function portUuid(p: Project, ref: string): string {
  const i = ref.lastIndexOf('.');
  if (i <= 0) throw new EditError('edit.notPort', { ref });
  const m = mod(p, ref.slice(0, i));
  const port = ref.slice(i + 1);
  const iface = interfacesOf(m.comp).find((f) => f.key === port);
  if (!iface) throw new EditError('edit.noPort', { module: ref.slice(0, i), port, ports: interfacesOf(m.comp).map((f) => f.key).join(', ') });
  return iface.interface_uuid;
}

function applyOne(p: Project, op: Op, catalog: Catalog | undefined, r: BatchResult): void {
  switch (op.op) {
    case 'add': {
      if (!catalog) throw new EditError('edit.noCatalog');
      const added = addTemplate(p, catalog.template(op.template), { name: op.name, group: op.group ? { name: op.group, sys: op.sys } : undefined });
      for (const [from, to] of Object.entries(op.names ?? {})) {
        const m = added.find((a) => nameOf(a.comp) === from);
        if (!m) throw new EditError('edit.templateRename', { template: op.template, from, names: added.map((a) => nameOf(a.comp)).join(', ') });
        renameModule(p, m, to);
      }
      r.added.push(...added.map((a) => nameOf(a.comp)));
      return;
    }
    case 'copy': {
      // Every parameter value is copied unchanged (clashes such as a duplicated IP are left for validation to report).
      const src = mod(p, op.module);
      assertNameFree(p, op.name ?? '');
      const parent = poseOf(src.comp).parentUuid;
      // its own group; a composite group's module_sys (e.g. a wheel set) does not carry over to a single module
      const single = src.group.module_componets.length === 1 && src.group.more_module_info.length === 0;
      const [copy] = addTemplate(p, { ...src.group, module_sys: single ? src.group.module_sys : '', module_componets: [src.comp], more_module_info: [] }, { name: op.name.trim() });
      for (const iface of interfacesOf(copy.comp)) iface.linked_interface_uuid = [];
      if (parent) setAttr(p, copy, 'struct/parentNodeUuid', parent);
      for (const [k, field] of Object.entries(POSE)) {
        const v = op.pose?.[k as keyof typeof op.pose];
        if (v === undefined) continue;
        setAttr(p, copy, `struct/${field}`, v);
        r.written.push({ module: op.name.trim(), path: `struct/${field}`, value: v });
      }
      r.added.push(op.name.trim());
      return;
    }
    case 'shape':
      setShape(p, mod(p, op.module), { l: op.l, w: op.w, h: op.h });
      for (const k of ['l', 'w', 'h'] as const) if (op[k] !== undefined) r.written.push({ module: op.module, path: `shape/${k}`, value: op[k]! });
      return;
    case 'remove':
      removeModule(p, mod(p, op.module));
      r.removed.push(op.module);
      return;
    case 'rename':
      renameModule(p, mod(p, op.module), op.to);
      return;
    case 'enable':
      setDisabled(p, mod(p, op.module), !op.enabled);
      return;
    case 'set':
      setAttr(p, mod(p, op.module), op.path, op.value);
      r.written.push({ module: op.module, path: op.path, value: op.value });
      return;
    case 'pose': {
      const m = mod(p, op.module);
      for (const [k, field] of Object.entries(POSE)) {
        const v = (op as Record<string, unknown>)[k];
        if (v === undefined) continue;
        setAttr(p, m, `struct/${field}`, v as number);
        r.written.push({ module: op.module, path: `struct/${field}`, value: v as number });
      }
      if (op.parent !== undefined) {
        const parent = mod(p, op.parent);
        setAttr(p, m, 'struct/parentNodeUuid', uuidOf(parent.comp));
        r.written.push({ module: op.module, path: 'struct/parentNodeUuid', value: op.parent });
      }
      return;
    }
    case 'link':
      link(p, portUuid(p, op.a), portUuid(p, op.b));
      return;
    case 'unlink':
      unlink(p, portUuid(p, op.a), portUuid(p, op.b));
      return;
    case 'addFunction':
      r.functions.push(addFunction(p, op.slot, op.variant, op.params ?? {}, { label: op.label, key: op.key, clone: op.clone, keep: op.keep, enabled: op.enabled }));
      return;
    case 'switchFunction':
      setFunctionEnabled(p, op.id, op.enabled);
      return;
    case 'setFunction':
      for (const [k, v] of Object.entries(op.params)) setFunctionParam(p, op.id, k, v);
      return;
    case 'removeFunction':
      removeFunction(p, op.id);
      return;
    default:
      throw new EditError('edit.unknownOp', { op: JSON.stringify((op as { op?: string }).op) });
  }
}

export class BatchError extends EditError {
  /** what went wrong in the failing operation (without the "operation N" prefix) */
  readonly cause: Message;
  constructor(readonly index: number, readonly op: Op, cause: Message) {
    super('edit.batch', { n: index + 1, op: String(op.op), detail: cause });
    this.cause = cause;
  }
}

/** Apply all operations, or none: on the first failure the project is restored and a BatchError names the operation. */
export function applyOps(p: Project, ops: Op[], catalog?: Catalog): BatchResult {
  const before = snapshot(p);
  const dirtyBefore = new Set(p.dirty);
  const r: BatchResult = { applied: 0, written: [], added: [], removed: [], functions: [] };
  for (const [i, op] of ops.entries()) {
    try {
      applyOne(p, op, catalog, r);
      r.applied++;
    } catch (err) {
      restore(p, before);
      p.dirty = dirtyBefore.size ? new Set([...dirtyBefore, 'comp', 'func']) : new Set(['comp', 'func']);
      throw new BatchError(i, op, messageOf(err));
    }
  }
  return r;
}
