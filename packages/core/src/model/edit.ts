/**
 * Edit operations. Each one mutates the decoded proto messages in place and marks the file dirty.
 * They keep the model structurally sound (reciprocal links, unique names, no dangling link UUIDs).
 */
import { touch, type Project } from '../codec/cmodel';
import { CompType, DataType, FuncAttrType, type BaseElement, type Component, type FuncAttribute, type InterfaceGroup, type ModuleInfo } from '../proto/index';
import {
  allRows, bindings, findRow, interfacesOf, mainTypeOf, modules, nameOf, portIndex, uuidOf, valueField,
  type Binding, type ModuleRef, type Scalar,
} from './view';
import { CodedError } from '../messages';

export class EditError extends CodedError {}

const DEFAULT_FIELD: Record<number, string> = {
  [DataType.STRING]: 'string_value', [DataType.IP]: 'string_value', [DataType.BOOL]: 'bool_value',
  [DataType.INT32]: 'int32_value', [DataType.UINT32]: 'uint32_value', [DataType.INT64]: 'int64_value',
  [DataType.UINT64]: 'uint64_value', [DataType.FLOAT]: 'float_value', [DataType.DOUBLE]: 'double_value',
  [DataType.COMBOX]: 'combo_type', [DataType.FIXED_E]: 'string_fix',
};
/** FuncDesc numbers its attribute types differently (FIXED_E = 11, DATA_COMBOX_E = 12): never use the table above for it. */
const FUNC_DEFAULT_FIELD: Record<number, string> = {
  ...DEFAULT_FIELD, [DataType.IP]: 'string_value',
  [FuncAttrType.FIXED_E]: 'string_fix', [FuncAttrType.DATA_COMBOX_E]: 'combo_type',
};
const INT_FIELDS = new Set(['int32_value', 'uint32_value', 'int64_value', 'uint64_value']);
/** What protobuf can hold without wrapping around; 64-bit values beyond 2^53 are written from their digits. */
const INT_RANGE: Record<string, [number, number]> = { int32_value: [-(2 ** 31), 2 ** 31 - 1], uint32_value: [0, 2 ** 32 - 1] };
const UNSIGNED = new Set(['uint32_value', 'uint64_value']);
const FLOAT_FIELDS = new Set(['float_value', 'double_value']);

let uuidSource: (() => string) | null = null;
export const newUuid = (): string => (uuidSource ? uuidSource() : globalThis.crypto.randomUUID().replace(/-/g, ''));

/** Run `fn` with UUIDs derived from `seed`, so the same build produces the same bytes. */
export function withSeededUuids<T>(seed: string, fn: () => T): T {
  let h1 = 0x811c9dc5, h2 = 0x01000193, n = 0;
  for (const c of seed) { h1 = Math.imul(h1 ^ c.charCodeAt(0), 16777619) >>> 0; h2 = Math.imul(h2 ^ c.charCodeAt(0), 2246822519) >>> 0; }
  const prev = uuidSource;
  uuidSource = () => {
    n++;
    let out = '';
    for (let i = 0; i < 4; i++) {
      let x = (h1 ^ Math.imul(n * 4 + i + 1, 2654435761) ^ h2) >>> 0;
      x = Math.imul(x ^ (x >>> 15), 2246822519) >>> 0;
      x = Math.imul(x ^ (x >>> 13), 3266489917) >>> 0;
      out += ((x ^ (x >>> 16)) >>> 0).toString(16).padStart(8, '0');
    }
    return out;
  };
  try {
    return fn();
  } finally {
    uuidSource = prev;
  }
}

/**
 * Set the value of one element, keeping the oneof member it already uses. An element without a value gets the field
 * of its type; `file` says whose type numbers those are (CompDesc and FuncDesc number them differently).
 */
export function setElementValue(el: BaseElement | FuncAttribute, value: Scalar, file: 'comp' | 'func' = 'comp'): void {
  const field = valueField(el) ?? (file === 'func' ? FUNC_DEFAULT_FIELD : DEFAULT_FIELD)[el.type];
  if (!field || field === 'bytes_value') throw new EditError('edit.notEditable', { key: el.key, type: String(el.type) });
  const rec = el as Record<string, unknown>;
  if (field === 'combo_type') {
    const combo = (rec.combo_type ??= { type_key: '', type_desc: '', type_groups: [] }) as { type_key: string; type_groups?: { key: string }[] };
    const key = String(value);
    const opts = combo.type_groups ?? [];
    if (opts.length && !opts.some((g) => g.key === key)) throw new EditError('edit.notOption', { value: key, key: el.key, options: opts.map((g) => g.key).join(', ') });
    combo.type_key = key;
    return;
  }
  if (field === 'bool_value') {
    if (typeof value === 'string' && !/^(true|false|0|1)$/i.test(value)) throw new EditError('edit.expectsBool', { key: el.key });
    rec[field] = value === true || value === 1 || /^(true|1)$/i.test(String(value));
    return;
  }
  if (INT_FIELDS.has(field) || FLOAT_FIELDS.has(field)) {
    const n = typeof value === 'number' ? value : Number(String(value).trim());
    if (String(value).trim() === '' || !Number.isFinite(n)) throw new EditError('edit.expectsNumber', { key: el.key });
    if (INT_FIELDS.has(field) && !Number.isInteger(n)) throw new EditError('edit.expectsInteger', { key: el.key });
    if (UNSIGNED.has(field) && n < 0) throw new EditError('edit.notNegative', { key: el.key });
    const range = INT_RANGE[field];
    if (range && (n < range[0] || n > range[1])) throw new EditError('edit.outOfRange', { key: el.key, value: String(value), min: range[0], max: range[1] });
    // 64-bit: a number past 2^53 has already lost digits, so such values are kept as the digits given
    if ((field === 'int64_value' || field === 'uint64_value') && !Number.isSafeInteger(n)) {
      const digits = String(value).trim();
      if (!/^-?\d+$/.test(digits)) throw new EditError('edit.outOfRange', { key: el.key, value: digits, min: Number.MIN_SAFE_INTEGER, max: Number.MAX_SAFE_INTEGER });
      rec[field] = digits;
      return;
    }
    rec[field] = n;
    return;
  }
  rec[field] = String(value);
}

/** Set a module parameter addressed by its row path (see `rows`). */
export function setAttr(p: Project, m: ModuleRef, path: string, value: Scalar): void {
  if (path === 'general/module_name') return renameModule(p, m, String(value));
  if (path === 'general/module_uuid') throw new EditError('edit.uuid');
  const row = findRow(m.comp, path);
  if (!row) throw new EditError('edit.noParam', { module: nameOf(m.comp), path });
  if (row.key === 'parentNodeUuid' && row.el.combo_type) {
    // The parent is a reference to another module, not a choice from a fixed list.
    const target = modules(p).find((o) => uuidOf(o.comp) === String(value));
    if (!target) throw new EditError('edit.parentMissing');
    if (target.comp === m.comp) throw new EditError('edit.parentSelf');
    row.el.combo_type.type_key = String(value);
    if (row.el.combo_type.type_groups.length === 1) row.el.combo_type.type_groups[0].key = String(value);
    touch(p, 'comp');
    return;
  }
  setElementValue(row.el, value);
  touch(p, 'comp');
}

export function setDisabled(p: Project, m: ModuleRef, disabled: boolean): void {
  m.comp.bool_disable = disabled;
  touch(p, 'comp');
}

/**
 * Change a module's outline (mm). A box takes length / width / height; a cylinder's diameter is its length
 * (and width); a sphere has only a diameter. The shape kind itself does not change.
 */
export function setShape(p: Project, m: ModuleRef, size: { l?: number; w?: number; h?: number }): void {
  const s = m.comp.general_attr?.module_shape;
  if (!s || !(s.box || s.cylinder || s.sphere)) throw new EditError('edit.noShape', { module: nameOf(m.comp) });
  const ok = (v: number | undefined, what: 'shape.length' | 'shape.width' | 'shape.height') => {
    if (v === undefined) return undefined;
    if (!Number.isFinite(v) || v < 0) throw new EditError('edit.shapeSize', { what: { code: what, vars: {} } });
    return Math.round(v);
  };
  const l = ok(size.l, 'shape.length'), w = ok(size.w, 'shape.width'), h = ok(size.h, 'shape.height');
  if (s.box) {
    if (l !== undefined) s.box.size_len = l;
    if (w !== undefined) s.box.size_width = w;
    if (h !== undefined) s.box.size_height = h;
  } else if (s.cylinder) {
    if (l !== undefined && w !== undefined && l !== w) throw new EditError('edit.cylinder');
    const d = l ?? w;
    if (d !== undefined) s.cylinder.diameter = d;
    if (h !== undefined) s.cylinder.height = h;
  } else if (s.sphere) {
    const d = l ?? w ?? h;
    if ([l, w, h].some((v) => v !== undefined && v !== d)) throw new EditError('edit.sphere');
    if (d !== undefined) s.sphere.diameter = d;
  }
  touch(p, 'comp');
}

/** Throws unless `name` is a valid module name that no other module (other than `except`) uses. */
export function assertNameFree(p: Project, name: string, except?: ModuleRef): void {
  if (!name.trim()) throw new EditError('edit.emptyName');
  if (modules(p).some((o) => o.comp !== except?.comp && nameOf(o.comp) === name.trim())) throw new EditError('edit.nameTaken', { name: name.trim() });
}

/**
 * Point DATA_FIXED_E component parameters (module references by name, e.g. a wheel's relateMotor) at new names.
 * Every COMBOX option is rewritten, selected or not, so switching an option later cannot resurrect an old name.
 */
export function rewriteModuleRefs(mods: ModuleRef[], renamed: Map<string, string>): number {
  let n = 0;
  for (const m of mods) for (const r of allRows(m.comp)) {
    const next = r.el.type === DataType.FIXED_E ? renamed.get(r.el.string_fix ?? '') : undefined;
    if (next !== undefined && next !== r.el.string_fix) { r.el.string_fix = next; n++; }
  }
  return n;
}

/** Rename a module and follow the rename in module references, function bindings and the module's own group name. */
export function renameModule(p: Project, m: ModuleRef, name: string): void {
  const next = name.trim();
  const old = nameOf(m.comp);
  if (next === old) return;
  assertNameFree(p, next, m);
  setElementValue(m.comp.general_attr!.module_name!, next);
  if (m.group.module_group_name === old && m.group.module_componets.length === 1) m.group.module_group_name = next;
  rewriteModuleRefs(modules(p), new Map([[old, next]]));
  touch(p, 'comp');
  for (const b of bindings(p)) {
    if (b.module === old) {
      setElementValue(b.el, next, 'func');
      touch(p, 'func');
    }
  }
  // the vendor tool stores some instances (actors) under their module's name in place of the variant key
  const variants = new Set<string>();
  const lib = (p.abi as { function_ability?: { child_function?: { attr?: { combox_param?: { custom_combox?: { element?: { key: string }[] } } }[] }[] }[] }).function_ability ?? [];
  for (const f of lib) for (const c of f.child_function ?? []) for (const a of c.attr ?? []) for (const e of a.combox_param?.custom_combox?.element ?? []) variants.add(e.key);
  for (const fn of p.func.function ?? []) for (const ch of fn.child_function ?? []) for (const a of ch.attr ?? []) {
    if (a.combox_param && a.combox_param.key === old && !variants.has(old)) {
      a.combox_param.key = next;
      touch(p, 'func');
    }
  }
}

function port(p: Project, uuid: string): { module: ModuleRef; iface: InterfaceGroup } {
  const found = portIndex(p).get(uuid);
  if (!found) throw new EditError('edit.noInterface', { uuid });
  return found;
}

const SERIAL_FAMILY = new Set(['SERIAL', 'RS485', 'RS232', 'RS422', 'UART']);
const COMPLEMENT: Record<string, string> = { DI: 'DO', DO: 'DI', PI: 'PO', PO: 'PI', AI: 'AO', AO: 'AI' };
/** Port types that may be linked: complementary I/O (DI↔DO, PI↔PO, AI↔AO), the serial family, or the same bus type. */
export function compatiblePorts(a: string, b: string): boolean {
  if (COMPLEMENT[a]) return COMPLEMENT[a] === b;
  if (SERIAL_FAMILY.has(a) && SERIAL_FAMILY.has(b)) return true;
  return a === b;
}

/** Connect two interfaces. The link is always written on both sides. */
export function link(p: Project, uuidA: string, uuidB: string): void {
  const a = port(p, uuidA), b = port(p, uuidB);
  if (a.iface === b.iface) throw new EditError('edit.linkSelf');
  // A controller's ETH ports are bridged by its on-board switch; vendor models record that as a link between them
  // (only ever on the main controller, which is also the only module link.self lets do it).
  const bridged = a.iface.type === 'ETH' && b.iface.type === 'ETH' && mainTypeOf(a.module.comp) === 'mainCPU';
  if (a.module.comp === b.module.comp && !bridged) throw new EditError('edit.linkOwn');
  if (!compatiblePorts(a.iface.type, b.iface.type)) throw new EditError('edit.linkType', { a: a.iface.type, b: b.iface.type });
  if (!a.iface.linked_interface_uuid.includes(uuidB)) a.iface.linked_interface_uuid.push(uuidB);
  if (!b.iface.linked_interface_uuid.includes(uuidA)) b.iface.linked_interface_uuid.push(uuidA);
  touch(p, 'comp');
}

/** Remove a connection from both sides (also clears duplicates). */
export function unlink(p: Project, uuidA: string, uuidB: string): void {
  const idx = portIndex(p);
  const strip = (self: string, other: string) => {
    const pt = idx.get(self);
    if (pt) pt.iface.linked_interface_uuid = pt.iface.linked_interface_uuid.filter((u) => u !== other);
  };
  strip(uuidA, uuidB);
  if (uuidA !== uuidB) strip(uuidB, uuidA);
  touch(p, 'comp');
}

export function setBinding(p: Project, b: Binding, moduleName: string): void {
  setElementValue(b.el, moduleName, 'func');
  touch(p, 'func');
}

export interface AddOptions {
  name?: string;
  /** Put the modules into this top-level group (joined if it exists, created otherwise). */
  group?: { name: string; sys?: string };
}
/**
 * Add a catalog template to the project. A template is a module group holding one module or a whole
 * assembly (e.g. a wheel set with motors and drivers). The copy gets fresh module and interface UUIDs,
 * unique names, keeps the links inside the assembly, and hangs under the chassis when there is one.
 */
export function addTemplate(p: Project, template: ModuleInfo, opts: AddOptions = {}): ModuleRef[] {
  const group = CompType.decode(CompType.encode(template as never).finish()) as unknown as ModuleInfo;
  const added: ModuleRef[] = [];
  const walk = (g: ModuleInfo, parent?: ModuleInfo) => {
    g.module_group_uuid = newUuid();
    for (const comp of g.module_componets) added.push({ comp, group: g, parentGroup: parent ?? p.comp });
    for (const child of g.more_module_info) walk(child, g);
  };
  walk(group);
  if (added.length === 0) throw new EditError('edit.emptyTemplate');

  const taken = new Set(modules(p).map((m) => nameOf(m.comp)));
  const unique = (base: string) => {
    let name = base.trim() || 'module';
    for (let i = 1; taken.has(name); i++) name = `${base}_${i}`;
    taken.add(name);
    return name;
  };
  const moduleIds = new Map<string, string>();
  const ifaceIds = new Map<string, string>();
  const renamed = new Map<string, string>();
  for (const { comp } of added) {
    const g = comp.general_attr;
    if (!g?.module_name) throw new EditError('edit.templateName');
    const name = unique(added.length === 1 && opts.name ? opts.name : nameOf(comp));
    renamed.set(nameOf(comp), name);
    setElementValue(g.module_name, name);
    const fresh = newUuid();
    if (g.module_uuid) {
      if (uuidOf(comp)) moduleIds.set(uuidOf(comp), fresh);
      setElementValue(g.module_uuid, fresh);
    }
    for (const iface of interfacesOf(comp)) {
      const id = newUuid();
      if (iface.interface_uuid) ifaceIds.set(iface.interface_uuid, id);
      iface.interface_uuid = id;
    }
  }
  // references between the added modules follow their new names; references to modules outside the template stay as
  // they are (module.reference reports them when they do not resolve)
  if (added.length > 1) rewriteModuleRefs(added, renamed);
  const chassis = modules(p).find((m) => mainTypeOf(m.comp) === 'chassis');
  for (const { comp } of added) {
    for (const iface of interfacesOf(comp)) {
      iface.linked_interface_uuid = iface.linked_interface_uuid.map((u) => ifaceIds.get(u)).filter((u): u is string => !!u);
    }
    const parent = comp.struct_param?.extend_params.find((e) => e.key === 'parentNodeUuid');
    const combo = parent?.combo_type;
    if (!parent || !combo) continue;
    const mapped = moduleIds.get(combo.type_key);
    if (mapped) combo.type_key = mapped;
    else if (chassis && mainTypeOf(comp) !== 'chassis') combo.type_key = uuidOf(chassis.comp);
    // the option list of a parent combo mirrors the selection
    if (combo.type_groups.length === 1) combo.type_groups[0].key = combo.type_key;
  }
  if (opts.group) {
    let target = p.comp.more_module_info.find((g) => g.module_group_name === opts.group!.name);
    if (!target) {
      target = CompType.create({ module_group_name: opts.group.name, module_group_uuid: newUuid(), module_sys: opts.group.sys ?? group.module_sys, module_componets: [], more_module_info: [], model_version: '' }) as unknown as ModuleInfo;
      p.comp.more_module_info.push(target);
    } else if (opts.group.sys !== undefined) target.module_sys = opts.group.sys;
    target.module_componets.push(...group.module_componets);
    target.more_module_info.push(...group.more_module_info);
    for (const a of added) if (a.group === group) { a.group = target; a.parentGroup = p.comp; }
  } else {
    group.module_group_name = added.length === 1 ? nameOf(added[0].comp) : unique(opts.name ?? group.module_group_name);
    p.comp.more_module_info.push(group);
  }
  touch(p, 'comp');
  return added;
}

/** Remove a module together with every link that pointed at it. Returns the function bindings left dangling. */
export function removeModule(p: Project, m: ModuleRef): Binding[] {
  const gone = new Set(interfacesOf(m.comp).map((i) => i.interface_uuid));
  for (const other of modules(p)) {
    if (other.comp === m.comp) continue;
    for (const iface of interfacesOf(other.comp)) {
      if (iface.linked_interface_uuid.some((u) => gone.has(u))) iface.linked_interface_uuid = iface.linked_interface_uuid.filter((u) => !gone.has(u));
    }
  }
  const i = m.group.module_componets.indexOf(m.comp);
  if (i < 0) throw new EditError('edit.notInProject', { module: nameOf(m.comp) });
  m.group.module_componets.splice(i, 1);
  if (m.parentGroup && m.group.module_componets.length === 0 && m.group.more_module_info.length === 0) {
    const gi = m.parentGroup.more_module_info.indexOf(m.group);
    if (gi >= 0) m.parentGroup.more_module_info.splice(gi, 1);
  }
  touch(p, 'comp');
  const name = nameOf(m.comp);
  return bindings(p).filter((b) => b.module === name);
}
