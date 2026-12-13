/**
 * AMR spec: a declarative description of a vehicle, compiled deterministically into a cmodel.
 *
 * The compiler knows no product, function or parameter by name. Modules come from catalog templates,
 * parameters are addressed by the core's row paths, functions by the capability library's slots and
 * variants. A spec always builds from its base, so applying it twice gives the same bytes.
 */
import { openCmodel, saveCmodel, touch, type Project } from '../codec/cmodel';
import { REF_SEP, type Catalog } from '../catalog/index';
import { instances, removeFunction, slots } from '../functions/index';
import { applyOps, BatchError, type Op, type Source } from '../model/batch';
import { EditError, withSeededUuids } from '../model/edit';
import {
  buses, findModule, ifaceValue, interfacesOf, links, mainTypeOf, modules, nameOf, portLabel, poseOf, productOf, rows,
  subTypeOf, vendorOf, type Scalar,
} from '../model/view';
import { messageOf, type Message } from '../messages';

export interface SpecModule {
  /** Catalog template id. Omit to change a module that already exists in the base. */
  template?: string;
  name?: string;
  /** For assembly templates: rename the modules it adds ({ templateName: newName }). */
  names?: Record<string, string>;
  /** Top-level group to put the module(s) in, and its subsystem. */
  group?: string;
  sys?: string;
  params?: Record<string, Scalar>;
  pose?: { x?: number; y?: number; z?: number; roll?: number; pitch?: number; yaw?: number; parent?: string };
  enabled?: boolean;
  remove?: boolean;
}
export interface SpecFunction {
  /** "function/child" (or "function/child/definition" where a child has several). */
  slot?: string;
  variant?: string;
  /** Stored in place of the variant key, as the vendor tool does for actors (the module name). */
  as?: string;
  /** Existing instance to change or remove (from describe_model / instances). */
  id?: string;
  /** Instance key to store (default: generated in the vendor format). */
  key?: string;
  /** Clone flag to store when it differs from the library. */
  clone?: boolean;
  /** For choices with the V2.0 on/off switch: false writes the instance switched off (the firmware ignores it). */
  enabled?: boolean;
  remove?: boolean;
  params?: Record<string, Scalar>;
}
export interface AmrSpec {
  amr: string;
  /** "blank" (default), a reference model name, or a path / model name resolved by the caller to a .cmodel. */
  base?: string;
  /** Start from the base's format and capability library but without its modules and function instances. */
  clear?: boolean;
  modules?: SpecModule[];
  links?: [string, string][];
  unlink?: [string, string][];
  allocate?: {
    canNodeIds?: { bus: string; start?: number }[];
    ips?: { bus: string; prefix: string; start: number }[];
  };
  functions?: SpecFunction[];
  /** Raw operations applied last (what edit_model records when a model has a spec). */
  edits?: Op[];
  /** "module.path" values that are Claude's proposals, not confirmed by Wang. */
  assumed?: string[];
}

export interface ProvenanceEntry { source: Source; value: Scalar }
/** "module|path" → origin of the value. */
export type Provenance = Record<string, ProvenanceEntry>;

export interface CompileResult {
  project: Project;
  bytes: Uint8Array;
  provenance: Provenance;
  added: string[];
  functions: string[];
  derived: { module: string; path: string; value: Scalar; rule: string }[];
}

export class SpecError extends EditError {
  /** the problem itself, without the spec path */
  readonly detail: Message;
  constructor(readonly specPath: string, detail: Message | string) {
    const d: Message = typeof detail === 'string' ? { code: 'raw', vars: { text: detail } } : detail;
    super('spec.at', { at: specPath, detail: d });
    this.detail = d;
  }
}

const POSE_PATH: Record<string, string> = { x: 'locCoordX', y: 'locCoordY', z: 'locCoordZ', roll: 'locCoordROLL', pitch: 'locCoordPITCH', yaw: 'locCoordYAW' };

/**
 * The provenance key ("module|path") of an `assumed` item, which a spec may write as "module|path",
 * "module.path" or "module.pose.x". Module names may contain dots, so the path is found by its section.
 */
export function assumedKey(item: string): string {
  const pose = /^(.+)\.pose\.(x|y|z|roll|pitch|yaw)$/.exec(item);
  if (pose) return `${pose[1]}|struct/${POSE_PATH[pose[2]]}`;
  if (item.includes('|')) return item;
  const path = /^(.+)\.((?:struct|if|private|general)\/.*)$/.exec(item);
  return path ? `${path[1]}|${path[2]}` : item;
}

/** Structural checks with spec paths, before anything is applied. */
export function checkShape(spec: unknown): string[] {
  const errs: string[] = [];
  const s = spec as AmrSpec;
  if (!s || typeof s !== 'object') return ['spec must be an object'];
  if (typeof s.amr !== 'string' || !s.amr.trim()) errs.push('amr: a model name is required');
  if (s.base !== undefined && typeof s.base !== 'string') errs.push('base: must be "blank" or a model path');
  const arr = (k: keyof AmrSpec) => s[k] !== undefined && !Array.isArray(s[k]) && errs.push(`${k}: must be a list`);
  (['modules', 'links', 'unlink', 'functions', 'edits', 'assumed'] as const).forEach(arr);
  if (errs.length) return errs;
  (s.modules ?? []).forEach((m, i) => {
    if (!m || typeof m !== 'object') return errs.push(`modules[${i}]: must be an object`);
    if (!m.template && !m.name) errs.push(`modules[${i}]: needs template or name`);
    if (m.params && typeof m.params !== 'object') errs.push(`modules[${i}].params: must be a map of path: value`);
    for (const [k, v] of Object.entries(m.params ?? {})) if (v === null || typeof v === 'object') errs.push(`modules[${i}].params.${k}: must be a single value`);
  });
  (s.links ?? []).forEach((l, i) => (!Array.isArray(l) || l.length !== 2) && errs.push(`links[${i}]: must be [module.port, module.port]`));
  (s.unlink ?? []).forEach((l, i) => (!Array.isArray(l) || l.length !== 2) && errs.push(`unlink[${i}]: must be [module.port, module.port]`));
  (s.functions ?? []).forEach((f, i) => {
    if (!f.id && !(f.slot && f.variant !== undefined)) errs.push(`functions[${i}]: needs slot and variant (new instance) or id (existing one)`);
  });
  return errs;
}

/** Translate the spec into operations, each tagged with its spec path and the provenance of what it writes. */
function plan(spec: AmrSpec): { op: Op; at: string; source: Source }[] {
  const out: { op: Op; at: string; source: Source }[] = [];
  const assumed = new Set(spec.assumed ?? []);
  const src = (module: string, path: string): Source => (assumed.has(`${module}.${path}`) || assumed.has(`${module}|${path}`) ? 'assumed' : 'spec');
  // every module first, so parents and links may refer to any module regardless of order
  (spec.modules ?? []).forEach((m, i) => {
    if (m.template) out.push({ op: { op: 'add', template: m.template, name: m.name, names: m.names, group: m.group, sys: m.group ? m.sys : undefined }, at: `modules[${i}]`, source: 'spec' });
  });
  (spec.modules ?? []).forEach((m, i) => {
    const at = `modules[${i}]`;
    const touches = m.params || m.pose || m.remove || m.enabled !== undefined;
    if (!touches) return;
    if (!m.name) throw new SpecError(at, { code: 'spec.needName', vars: {} });
    const target = m.name;
    if (m.remove) { out.push({ op: { op: 'remove', module: target }, at: `${at}.remove`, source: 'spec' }); return; }
    if (m.enabled !== undefined) out.push({ op: { op: 'enable', module: target, enabled: m.enabled }, at: `${at}.enabled`, source: 'spec' });
    for (const [path, value] of Object.entries(m.params ?? {})) out.push({ op: { op: 'set', module: target, path, value }, at: `${at}.params.${path}`, source: src(target, path) });
    for (const [k, v] of Object.entries(m.pose ?? {})) {
      if (v === undefined) continue;
      if (k === 'parent') { out.push({ op: { op: 'pose', module: target, parent: String(v) }, at: `${at}.pose.parent`, source: 'spec' }); continue; }
      if (!POSE_PATH[k]) throw new SpecError(`${at}.pose.${k}`, { code: 'spec.poseField', vars: { fields: Object.keys(POSE_PATH).join(', ') } });
      const path = `struct/${POSE_PATH[k]}`;
      out.push({ op: { op: 'set', module: target, path, value: v as number }, at: `${at}.pose.${k}`, source: assumed.has(`${target}.pose.${k}`) ? 'assumed' : src(target, path) });
    }
  });
  (spec.unlink ?? []).forEach(([a, b], i) => out.push({ op: { op: 'unlink', a, b }, at: `unlink[${i}]`, source: 'spec' }));
  (spec.links ?? []).forEach(([a, b], i) => out.push({ op: { op: 'link', a, b }, at: `links[${i}]`, source: 'spec' }));
  (spec.functions ?? []).forEach((f, i) => {
    const at = `functions[${i}]`;
    if (f.id && f.remove) out.push({ op: { op: 'removeFunction', id: f.id }, at, source: 'spec' });
    else if (f.id) {
      if (f.params || f.enabled === undefined) out.push({ op: { op: 'setFunction', id: f.id, params: f.params ?? {} }, at, source: 'spec' });
      if (f.enabled !== undefined) out.push({ op: { op: 'switchFunction', id: f.id, enabled: f.enabled }, at, source: 'spec' });
    } else out.push({ op: { op: 'addFunction', slot: f.slot!, variant: f.variant!, params: f.params ?? {}, label: f.as, key: f.key, clone: f.clone, enabled: f.enabled }, at, source: 'spec' });
  });
  (spec.edits ?? []).forEach((op, i) => out.push({ op, at: `edits[${i}]`, source: 'edit' }));
  return out;
}

/** Spec paths are relative to a module entry; modules without a name get theirs from the template after adding. */
function resolveNames(spec: AmrSpec, catalog: Catalog): AmrSpec {
  const copy: AmrSpec = JSON.parse(JSON.stringify(spec));
  for (const m of copy.modules ?? []) {
    if (m.name || !m.template) continue;
    const entry = catalog.byId(m.template);
    if (entry && entry.components === 1) m.name = entry.name;
  }
  return copy;
}

/** Allocation order: by port label, numbers compared as numbers (driver_2 before driver_10). */
const byName = <T extends { module: { comp: unknown }; iface: { key: string } }>(ports: T[]): T[] =>
  [...ports].sort((a, b) => portLabel(a as never).localeCompare(portLabel(b as never), undefined, { numeric: true }));

function allocate(p: Project, spec: AmrSpec, explicit: Set<string>): CompileResult['derived'] {
  const derived: CompileResult['derived'] = [];
  const busOf = (ref: string) => {
    const bus = buses(p).find((b) => b.ports.some((pt) => portLabel(pt) === ref));
    if (!bus) throw new SpecError('allocate', { code: 'spec.notConnected', vars: { ref } });
    return bus;
  };
  for (const [i, a] of (spec.allocate?.canNodeIds ?? []).entries()) {
    const bus = busOf(a.bus);
    let next = a.start ?? 1;
    const used = new Set<number>();
    for (const pt of bus.ports) if (explicit.has(`${nameOf(pt.module.comp)}|if/${pt.iface.key}/param/nodeId`)) used.add(Number(ifaceValue(pt.iface, 'nodeId')));
    for (const pt of byName(bus.ports)) {
      if (portLabel(pt) === a.bus) continue;
      const key = `${nameOf(pt.module.comp)}|if/${pt.iface.key}/param/nodeId`;
      if (explicit.has(key) || ifaceValue(pt.iface, 'nodeId') === undefined) continue;
      while (used.has(next)) next++;
      try {
        applyOps(p, [{ op: 'set', module: nameOf(pt.module.comp), path: `if/${pt.iface.key}/param/nodeId`, value: next }]);
      } catch (err) {
        throw new SpecError(`allocate.canNodeIds[${i}]`, messageOf(err));
      }
      derived.push({ module: nameOf(pt.module.comp), path: `if/${pt.iface.key}/param/nodeId`, value: next, rule: `canNodeIds on ${a.bus}` });
      used.add(next++);
    }
  }
  for (const [i, a] of (spec.allocate?.ips ?? []).entries()) {
    const bus = busOf(a.bus);
    const prefix = a.prefix.replace(/\.$/, '');
    let next = a.start;
    // addresses on this subnet already given explicitly (as the node-ID allocation does) are skipped
    const used = new Set<number>();
    for (const pt of bus.ports) {
      const ip = String(ifaceValue(pt.iface, 'ip') ?? '');
      if (explicit.has(`${nameOf(pt.module.comp)}|if/${pt.iface.key}/param/ip`) && ip.startsWith(`${prefix}.`)) used.add(Number(ip.slice(prefix.length + 1)));
    }
    for (const pt of byName(bus.ports)) {
      if (portLabel(pt) === a.bus || ifaceValue(pt.iface, 'ip') === undefined) continue;
      const key = `${nameOf(pt.module.comp)}|if/${pt.iface.key}/param/ip`;
      if (explicit.has(key)) continue;
      while (used.has(next)) next++;
      if (next > 254) throw new SpecError(`allocate.ips[${i}]`, { code: 'spec.ipsExhausted', vars: { prefix, start: a.start } });
      used.add(next);
      const ip = `${prefix}.${next++}`;
      try {
        applyOps(p, [{ op: 'set', module: nameOf(pt.module.comp), path: `if/${pt.iface.key}/param/ip`, value: ip }]);
      } catch (err) {
        throw new SpecError(`allocate.ips[${i}]`, messageOf(err));
      }
      derived.push({ module: nameOf(pt.module.comp), path: `if/${pt.iface.key}/param/ip`, value: ip, rule: `ips on ${a.bus}` });
    }
  }
  return derived;
}

export interface NewModelOptions {
  name: string;
  /** catalog template ids */
  chassis: string;
  wheels?: string[];
  controller?: string;
  /** a variant of the navigation function slot (e.g. NAVI_SLAM); its sensor is bound later */
  navigation?: { slot: string; variant: string };
  vendor?: string;
  materialCode?: string;
  version?: string;
}

/** The spec for a new vehicle started from scratch (what the web UI's "new model" and a conversation both start from). */
export function newModelSpec(o: NewModelOptions): AmrSpec {
  const identity: Record<string, Scalar> = {};
  if (o.vendor) identity['general/vender_name'] = o.vendor;
  if (o.materialCode) identity['general/material_code'] = o.materialCode;
  if (o.version) identity['general/version_info'] = o.version;
  return {
    amr: o.name,
    modules: [
      { template: o.chassis, ...(Object.keys(identity).length ? { params: identity } : {}) },
      ...(o.wheels ?? []).map((template) => ({ template })),
      ...(o.controller ? [{ template: o.controller }] : []),
    ],
    ...(o.navigation ? { functions: [{ slot: o.navigation.slot, variant: o.navigation.variant }] } : {}),
  };
}

/**
 * Build the model described by `spec` on top of `base` (bytes of a .cmodel; the catalog's blank model when omitted).
 * Throws SpecError naming the spec path of the first problem. Nothing is written to disk.
 */
export function compileSpec(input: AmrSpec, catalog: Catalog, base?: Uint8Array): CompileResult {
  const shape = checkShape(input);
  if (shape.length) throw new SpecError(shape[0].split(':')[0], shape[0].split(':').slice(1).join(':').trim());
  const spec = resolveNames(input, catalog);
  return withSeededUuids(`amr:${spec.amr}`, () => {
    const baseBytes = base ?? (spec.base && spec.base !== 'blank' ? catalog.reference(spec.base) : undefined);
    if (spec.base && spec.base !== 'blank' && !baseBytes) throw new SpecError('base', { code: 'spec.base', vars: { base: spec.base, refs: catalog.references.join(', ') || '—' } });
    const project = openCmodel(baseBytes ?? catalog.blank(), spec.amr);
    if (spec.clear) clearProject(project);
    const steps = plan(spec);
    const provenance: Provenance = {};
    const added: string[] = [];
    const functions: string[] = [];
    const keep = new Set<string>();
    for (const step of steps) {
      let r;
      if (step.op.op === 'addFunction') step.op.keep = keep;
      try {
        r = applyOps(project, [step.op], catalog);
      } catch (err) {
        throw new SpecError(step.at, err instanceof BatchError ? err.cause : messageOf(err));
      }
      added.push(...r.added);
      functions.push(...r.functions);
      if (step.op.op === 'addFunction' && r.functions.length && Object.keys(step.op.params ?? {}).length === 0) {
        const added = instances(project).find((i) => i.key === r!.functions[0]);
        if (added?.empty) keep.add(added.key);
      }
      for (const w of r.written) provenance[`${w.module}|${w.path}`] = { source: step.source, value: w.value };
    }
    const derived = allocate(project, spec, new Set(Object.keys(provenance)));
    for (const d of derived) provenance[`${d.module}|${d.path}`] = { source: 'derived', value: d.value };
    project.name = spec.amr;
    // a fixed archive timestamp: the same spec gives the same bytes
    const bytes = saveCmodel(project);
    return { project, bytes, provenance, added, functions, derived };
  });
}

/** Remove every module and reset every function definition to its parameter-less placeholder. */
export function clearProject(p: Project): void {
  p.comp.module_componets = [];
  p.comp.more_module_info = [];
  for (const i of [...instances(p)].reverse()) if (!i.empty) removeFunction(p, i.id);
  touch(p, 'comp');
}

/* ───────── model → spec ───────── */

export interface ExtractResult {
  spec: AmrSpec;
  /** Modules whose template is only a near match, and parameters a template cannot carry. */
  notes: string[];
}

/**
 * Describe an existing model as a spec on a blank base: each module mapped to its catalog template,
 * with the parameters that differ from the template's defaults; all links; all configured functions.
 */
export interface ExtractOptions {
  /** Use the modules of this reference model as templates where names match, and it (cleared) as the base. */
  reference?: string;
}

export function extractSpec(p: Project, catalog: Catalog, opts: ExtractOptions = {}): ExtractResult {
  const notes: string[] = [];
  const spec: AmrSpec = { amr: p.name, base: opts.reference ?? 'blank', ...(opts.reference ? { clear: true } : {}), modules: [], links: [], functions: [] };
  const tplPorts = new Map<string, Set<string>>();
  for (const m of modules(p)) {
    const name = nameOf(m.comp);
    const exact = catalog.entries.filter((e) => e.components === 1 && e.subType === subTypeOf(m.comp) && e.mainType === mainTypeOf(m.comp) && e.vendor === vendorOf(m.comp) && e.product === productOf(m.comp));
    const near = catalog.entries.filter((e) => e.components === 1 && e.subType === subTypeOf(m.comp) && e.mainType === mainTypeOf(m.comp));
    const own = opts.reference ? catalog.byId(`${opts.reference}${REF_SEP}${name}`) : undefined;
    const entry = own ?? exact.find((e) => e.name === name) ?? exact[0] ?? near.find((e) => /common/i.test(e.id)) ?? near[0];
    if (!entry) { notes.push(`${name}: no template of type ${mainTypeOf(m.comp)}/${subTypeOf(m.comp)}; left out`); continue; }
    if (!own && !exact.length) notes.push(`${name}: no exact template for ${vendorOf(m.comp) || '?'} ${productOf(m.comp) || '?'}; based on ${entry.id}`);
    const tpl = catalog.template(entry.id).module_componets[0];
    const tplRowDefs = new Map(rows(tpl).map((r) => [r.path, r]));
    const tplRows = new Map(rows(tpl).map((r) => [r.path, r.value]));
    tplPorts.set(name, new Set(interfacesOf(tpl).map((i) => i.key)));
    const params: Record<string, Scalar> = {};
    for (const r of rows(m.comp)) {
      if (['general/module_name', 'general/module_uuid', 'general/version_info'].includes(r.path)) continue;
      if (r.key === 'parentNodeUuid') continue;
      if (!tplRows.has(r.path)) { if (r.value !== '' && r.value !== 0 && r.value !== false) notes.push(`${name}: ${r.path} = ${r.value} has no place in template ${entry.id}`); continue; }
      if (tplRows.get(r.path) === r.value) continue;
      const tr = tplRowDefs.get(r.path)!;
      if (tr.type === 'combo' && tr.options?.length && !tr.options.some((o) => o.key === r.value) && tr.key !== 'parentNodeUuid') {
        notes.push(`${name}: ${r.path} = ${r.value} is not an option in template ${entry.id} (${tr.options.map((o) => o.key).join(', ')})`);
        continue;
      }
      params[r.path] = r.value;
    }
    const entrySpec: SpecModule = { template: entry.id, name };
    if (m.group.module_group_name && m.group.module_group_name !== name) { entrySpec.group = m.group.module_group_name; if (m.group.module_sys) entrySpec.sys = m.group.module_sys; }
    else if (m.group.module_sys) { entrySpec.group = m.group.module_group_name; entrySpec.sys = m.group.module_sys; }
    const parent = poseOf(m.comp).parentUuid;
    const parentMod = parent ? findModule(p, parent) : undefined;
    if (parentMod && tplRows.has('struct/parentNodeUuid')) entrySpec.pose = { parent: nameOf(parentMod.comp) };
    else if (parentMod) notes.push(`${name}: parent ${nameOf(parentMod.comp)} has no place in template ${entry.id}`);
    if (m.comp.bool_disable) entrySpec.enabled = false;
    if (Object.keys(params).length) entrySpec.params = params;
    spec.modules!.push(entrySpec);
  }
  for (const l of links(p)) {
    const missing = [l.a, l.b].find((pt) => !tplPorts.get(nameOf(pt.module.comp))?.has(pt.iface.key));
    if (missing) { notes.push(`link ${portLabel(l.a)} ↔ ${portLabel(l.b)}: template of ${nameOf(missing.module.comp)} has no port ${missing.iface.key}`); continue; }
    spec.links!.push([portLabel(l.a), portLabel(l.b)]);
  }
  const lib = slots(p);
  const all = instances(p);
  for (const i of all) {
    const def = lib.find((s) => s.slot === i.slot);
    // a placeholder is implied by an empty slot; record it only where it sits next to real instances
    if (i.empty && !all.some((o) => o.slot === i.slot && !o.empty)) continue;
    const params: Record<string, Scalar> = {};
    const variant = def?.variants.find((v) => v.key === i.variant);
    for (const [k, v] of Object.entries(i.params)) {
      const d = variant?.params.find((x) => x.key === k);
      if (!d || d.default !== v) params[k] = v;
    }
    const libClone = def?.repeatable ?? true;
    spec.functions!.push({
      slot: i.slot, variant: i.variant, ...(i.label ? { as: i.label } : {}), ...(Object.keys(params).length ? { params } : {}),
      ...(opts.reference ? { key: i.key } : {}), ...(i.clone !== libClone ? { clone: i.clone } : {}),
      ...(i.enabled === false ? { enabled: false } : {}),
    });
  }
  return { spec, notes };
}

/** Values a reviewer should confirm: poses, parameters of connected ports, required fields, chassis limits — whose origin is still the template. */
export function reviewList(p: Project, provenance: Provenance): { module: string; path: string; value: Scalar; source: Source }[] {
  const out: { module: string; path: string; value: Scalar; source: Source }[] = [];
  for (const m of modules(p)) {
    const name = nameOf(m.comp);
    const linked = new Set(interfacesOf(m.comp).filter((i) => i.linked_interface_uuid.length).map((i) => i.key));
    for (const r of rows(m.comp)) {
      if (r.hidden || r.readonly) continue;
      const relevant = (r.section === 'struct' && /locCoord/.test(r.key)) || (r.section === 'interface' && linked.has(r.group) && r.path.includes('/param/')) ||
        r.required || (r.section === 'private' && mainTypeOf(m.comp) === 'chassis');
      if (!relevant) continue;
      const prov = provenance[`${name}|${r.path}`];
      const source: Source = prov?.source ?? 'template';
      if (source === 'spec' || source === 'derived') continue;
      out.push({ module: name, path: r.path, value: r.value, source });
    }
  }
  return out;
}

