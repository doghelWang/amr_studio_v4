/**
 * Function instances (FuncDesc), driven entirely by the capability library (AbiSet.function_ability).
 *
 * AbiSet describes, per function/child function, the selectable variants (custom combox elements), the
 * parameters of each variant, nested choices with their default, and for module references (FIXED_E)
 * which module types are accepted (`fixed_source`, "mainType/subType"). A FuncDesc instance is that
 * variant with its values filled in. Nothing here knows any function, variant or module type by name.
 */
import { touch, type Project } from '../codec/cmodel';
import { decode, encode, FuncCommonAttrType, FuncFunctionType, FuncChildType, toPlain } from '../proto/index';
import type { ChildFunction, FuncAttribute, FuncComboAttr, RobotFunction } from '../proto/types';
import {
  FUNC_ON_FIELD, FUNC_V2_FIELD, functionSwitch, hasFunctionSwitch, mainTypeOf, modules, nameOf, subTypeOf, unknownVarints, valueField, valueOf,
  type Scalar,
} from '../model/view';
import { EditError, setElementValue } from '../model/edit';
import type { Message } from '../messages';

/* ───────── AbiSet (plain form) ───────── */

interface AbiAttr {
  key: string; desc?: string; tips?: string; type?: string; unit?: string; fixed_source?: string[];
  string_value?: string; bool_value?: boolean; int32_value?: number; uint32_value?: number; int64_value?: string;
  uint64_value?: string; float_value?: number; double_value?: number; string_fix?: string; combo_type?: unknown;
  [k: string]: unknown;
}
interface AbiArray { group_key?: string; group_name?: string; option?: string; attr_params?: AbiAttr[] }
interface AbiElement { key: string; desc?: string; array_attr?: AbiArray[]; combox_attr?: AbiCombo[] }
interface AbiCombo { key: string; desc?: string; custom_combox?: { element?: AbiElement[]; default_select?: string } }
interface AbiCommon { key: string; type?: string; combox_param?: AbiCombo; array_param?: AbiArray; clone_enable?: boolean }
interface AbiChild { type: string; desc?: string; key?: string; attr?: AbiCommon[]; clone_enable?: boolean }
interface AbiFunction { type: string; desc?: string; child_function?: AbiChild[] }

const VALUE_KEYS = ['string_value', 'bool_value', 'int32_value', 'uint32_value', 'int64_value', 'uint64_value', 'float_value', 'double_value', 'bytes_value', 'string_fix', 'combo_type'];

/** The library's choice as decoded (with its kept unknown fields), which the plain form above leaves out. */
function rawAbiCombo(p: Project, func: string, child: string, key: string): object | undefined {
  const lib = (p.abi as { function_ability?: { type: string; child_function?: { type: string; attr?: { key: string; combox_param?: object }[] }[] }[] }).function_ability ?? [];
  return lib.find((f) => f.type === func)?.child_function?.find((c) => c.type === child)?.attr?.find((a) => a.key === key)?.combox_param;
}

function abiFunctions(p: Project): AbiFunction[] {
  return ((toPlain('abi', p.abi) as { function_ability?: AbiFunction[] }).function_ability ?? []);
}

/* ───────── public description of slots ───────── */

export interface ParamSpec {
  key: string; desc: string; type: string; unit?: string; default?: Scalar;
  /** For module references: accepted "mainType/subType" pairs. */
  accepts?: string[];
  /** For nested choices: the options and the default. */
  options?: { key: string; desc: string }[];
  /**
   * When the parameter belongs to a branch of a nested choice: the choices that must be selected for it to
   * apply. Each entry is one path (all of its conditions hold); the parameter applies when any path holds.
   * Absent: it always applies.
   */
  when?: ParamCondition[][];
}
/** One selected option of a nested choice: `key` is the choice name, `value` the option key. */
export interface ParamCondition { key: string; value: string }
export interface VariantSpec { key: string; desc: string; params: ParamSpec[]; empty: boolean }
export interface SlotSpec {
  slot: string; func: string; child: string; desc: string; funcDesc: string;
  /** Name of the choice (e.g. "safeIOType"). Absent for array-only slots. */
  choice?: string;
  variants: VariantSpec[]; repeatable: boolean; instances: number;
}

function paramsOf(el: AbiElement, path: ParamCondition[] = [], out: ParamSpec[] = []): ParamSpec[] {
  // A parameter can sit in several branches (e.g. "func_param" under each application); it is listed once,
  // with every path that leads to it, so the label stays the library's own description.
  const add = (ps: ParamSpec): void => {
    const seen = out.find((o) => o.key === ps.key);
    if (!seen) { out.push(path.length ? { ...ps, when: [path] } : ps); return; }
    if (!seen.when) return; // already applies everywhere
    if (!path.length) delete seen.when;
    else seen.when.push(path);
  };
  for (const arr of el.array_attr ?? []) {
    for (const a of arr.attr_params ?? []) {
      const vk = VALUE_KEYS.find((k) => a[k] !== undefined);
      const raw = vk ? a[vk] : undefined;
      add({
        key: a.key, desc: a.desc ?? '', type: String(a.type ?? 'STRING_E').replace(/_E$/, '').toLowerCase(), unit: a.unit || undefined,
        default: raw === undefined || typeof raw === 'object' ? undefined : (raw as Scalar),
        accepts: a.fixed_source?.length ? a.fixed_source : undefined,
      });
    }
  }
  for (const c of el.combox_attr ?? []) {
    const els = c.custom_combox?.element ?? [];
    add({ key: c.key, desc: c.desc ?? '', type: 'choice', default: c.custom_combox?.default_select || els[0]?.key, options: els.map((e) => ({ key: e.key, desc: e.desc ?? '' })) });
    for (const e of els) paramsOf(e, [...path, { key: c.key, value: e.key }], out);
  }
  return out;
}

/**
 * The parameters of a variant that apply to the given values, with their nesting depth (number of choices
 * above them on the path that holds). A choice without a value counts as its default option.
 */
export function activeParams(params: ParamSpec[], values: Record<string, Scalar | undefined>): { spec: ParamSpec; depth: number }[] {
  const choice = (k: string): string | undefined => {
    const v = values[k];
    return v !== undefined && v !== '' ? String(v) : (params.find((x) => x.key === k)?.default as string | undefined);
  };
  // keep only what applies, remembering under which choice each parameter sits
  const parentOf = new Map<string, string | undefined>();
  for (const spec of params) {
    if (!spec.when) { parentOf.set(spec.key, undefined); continue; }
    const hit = spec.when.find((path) => path.every((c) => choice(c.key) === c.value));
    if (hit) parentOf.set(spec.key, hit[hit.length - 1].key);
  }
  // emit as a tree: each parameter right after the choice it depends on, in library order
  const out: { spec: ParamSpec; depth: number }[] = [];
  const emit = (parent: string | undefined, depth: number): void => {
    for (const spec of params) {
      if (!parentOf.has(spec.key) || parentOf.get(spec.key) !== parent) continue;
      out.push({ spec, depth });
      if (spec.type === 'choice') emit(spec.key, depth + 1);
    }
  };
  emit(undefined, 0);
  return out;
}

export function slots(p: Project): SlotSpec[] {
  const counts = new Map<string, number>();
  for (const i of instances(p)) counts.set(i.slot, (counts.get(i.slot) ?? 0) + 1);
  const out: SlotSpec[] = [];
  for (const fn of abiFunctions(p)) {
    for (const ch of fn.child_function ?? []) {
      const defs = ch.attr ?? [];
      for (const attr of defs) {
        const els = attr.combox_param?.custom_combox?.element ?? [];
        const variants: VariantSpec[] = attr.combox_param
          ? els.map((e) => { const ps = paramsOf(e); return { key: e.key, desc: e.desc ?? '', params: ps, empty: ps.length === 0 }; })
          : [{ key: '', desc: 'parameters', params: paramsOf({ key: '', array_attr: attr.array_param ? [attr.array_param] : [] }), empty: false }];
        const slot = slotId(fn.type, ch.type, attr.key, defs.length);
        out.push({ slot, func: fn.type, child: ch.type, desc: defs.length > 1 ? `${ch.desc ?? ''} / ${attr.combox_param?.desc ?? attr.key}` : ch.desc ?? '', funcDesc: fn.desc ?? '', choice: attr.combox_param?.key, variants, repeatable: !!attr.clone_enable, instances: counts.get(slot) ?? 0 });
      }
    }
  }
  return out;
}

const slotId = (func: string, child: string, attrKey: string, defs: number) => (defs > 1 ? `${func}/${child}/${attrKey}` : `${func}/${child}`);
/** Library definition an instance was made from: same base key (key without _NNNNN) or same choice name. */
function defOf(ch: AbiChild | undefined, key: string, comb?: string): AbiCommon | undefined {
  const defs = ch?.attr ?? [];
  const base = key.replace(/_\d+$/, '');
  return defs.find((d) => d.key === base) ?? defs.find((d) => comb && d.combox_param?.key === comb) ?? (defs.length === 1 ? defs[0] : undefined);
}

/* ───────── instances in FuncDesc ───────── */

export interface Instance {
  /** Stable handle: the key, or key#n when the vendor data repeats a key. */
  id: string;
  slot: string; func: string; child: string; key: string; variant: string;
  /** What the model stores in place of the variant key, when it differs (e.g. a module name). */
  label?: string;
  /** Flat parameter values, including nested choices (by their name). */
  params: Record<string, Scalar>;
  /** True for a variant without parameters (a "none" placeholder). */
  empty: boolean;
  /** The instance's clone flag as stored. */
  clone: boolean;
  /** Instances with the V2.0 switch: whether it is on (the firmware ignores it when off). Absent: no switch, always used. */
  enabled?: boolean;
}

function flatParams(c: FuncComboAttr | undefined, out: Record<string, Scalar>): void {
  if (!c) return;
  for (const arr of c.array_attr ?? []) for (const a of arr.attr_params ?? []) out[a.key] = valueOf(a);
  for (const sub of c.combox_attr ?? []) {
    out[sub.comb_name] = sub.key;
    flatParams(sub, out);
  }
}

export function instances(p: Project): Instance[] {
  const lib = abiFunctions(p);
  const out: Instance[] = [];
  for (const fn of p.func.function ?? []) {
    for (const ch of fn.child_function ?? []) {
      const abiCh = lib.find((f) => f.type === fn.type)?.child_function?.find((c) => c.type === ch.type);
      for (const a of ch.attr ?? []) {
        const params: Record<string, Scalar> = {};
        if (a.combox_param) flatParams(a.combox_param, params);
        else for (const x of a.array_param?.attr_params ?? []) params[x.key] = valueOf(x);
        const def = defOf(abiCh, a.key, a.combox_param?.comb_name);
        const stored = a.combox_param?.key ?? '';
        const variant = def ? resolveVariant(p, def, stored, a.combox_param?.desc) : stored;
        out.push({
          id: a.key,
          slot: slotId(fn.type, ch.type, def?.key ?? a.key, abiCh?.attr?.length ?? 1), func: fn.type, child: ch.type, key: a.key,
          variant, label: variant !== stored ? stored : undefined, params, empty: Object.keys(params).length === 0, clone: !!a.clone_enable,
          ...(functionSwitch(a) !== undefined ? { enabled: functionSwitch(a) } : {}),
        });
      }
    }
  }
  const seen = new Map<string, number>();
  for (const i of out) {
    const n = (seen.get(i.key) ?? 0) + 1;
    seen.set(i.key, n);
    if (n > 1) i.id = `${i.key}#${n}`;
  }
  return out;
}

/**
 * The library key of a stored choice. The vendor tool stores some choices under a module's name instead of
 * the key (an actor instance of variant "lift" is stored as "lifter", the name of the module whose sub type
 * is "lift"); those are resolved through the model's modules, then by description.
 */
function resolveVariant(p: Project, def: AbiCommon, stored: string, desc?: string): string {
  const els = def.combox_param?.custom_combox?.element ?? [];
  if (els.some((e) => e.key === stored)) return stored;
  const m = modules(p).find((x) => nameOf(x.comp) === stored);
  const bySub = m && els.find((e) => e.key === subTypeOf(m.comp));
  if (bySub) return bySub.key;
  return els.find((e) => desc && e.desc === desc)?.key ?? stored;
}

/* ───────── building an instance from the library ───────── */

const FIELD_OF_TYPE: Record<string, string> = {
  STRING_E: 'string_value', IP_E: 'string_value', BOOL_E: 'bool_value', INT32_E: 'int32_value', UINT32_E: 'uint32_value',
  INT64_E: 'int64_value', UINT64_E: 'uint64_value', FLOAT_E: 'float_value', DOUBLE_E: 'double_value', FIXED_E: 'string_fix',
};

function toFuncAttr(a: AbiAttr): Record<string, unknown> {
  const out: Record<string, unknown> = { key: a.key, type: a.type ?? 'STRING_E' };
  for (const k of VALUE_KEYS) if (a[k] !== undefined) out[k] = a[k];
  // A parameter the library leaves without a value gets the value field of its type (by enum name: the two
  // proto files number MESSAGE_ATTRIBUTE_TYPE differently, so numbers must not be used here).
  if (!VALUE_KEYS.some((k) => out[k] !== undefined)) {
    const field = FIELD_OF_TYPE[String(out.type)];
    if (field) out[field] = field === 'bool_value' ? false : /int|float|double/.test(field) ? 0 : '';
  }
  // A module reference (FIXED_E) is stored as string_fix, even where the library gives its default as a combo.
  if (out.type === 'FIXED_E' && out.combo_type !== undefined && out.string_fix === undefined) {
    out.string_fix = (out.combo_type as { type_key?: string }).type_key ?? '';
    delete out.combo_type;
  }
  if (a.fixed_source?.length) out.fixedSource = a.fixed_source;
  if (a.unit) out.unit = a.unit;
  return out;
}
const toFuncArray = (arr: AbiArray) => ({ group_key: arr.group_key, group_name: arr.group_name, option: arr.option, attr_params: (arr.attr_params ?? []).map(toFuncAttr) });

function toFuncCombo(comb: string, el: AbiElement, choose: (combo: AbiCombo) => AbiElement | undefined): Record<string, unknown> {
  return {
    comb_name: comb, key: el.key, desc: el.desc ?? '',
    array_attr: (el.array_attr ?? []).map(toFuncArray),
    combox_attr: (el.combox_attr ?? []).map((c) => {
      const chosen = choose(c);
      if (!chosen) throw new EditError('fn.noOption', { key: c.key });
      return toFuncCombo(c.key, chosen, choose);
    }),
  };
}

function findSlot(p: Project, slot: string, variant?: string): { fn: AbiFunction; ch: AbiChild; def: AbiCommon } {
  const [func, child, attrKey] = slot.split('/');
  const fn = abiFunctions(p).find((f) => f.type === func);
  const ch = fn?.child_function?.find((c) => c.type === child);
  if (!fn || !ch) throw new EditError('fn.unknownSlot', { slot });
  const defs = ch.attr ?? [];
  const def = attrKey ? defs.find((d) => d.key === attrKey)
    : defs.length === 1 ? defs[0]
      : defs.find((d) => d.combox_param?.custom_combox?.element?.some((e) => e.key === variant));
  if (!def) throw new EditError('fn.ambiguous', { slot, defs: defs.map((d) => `${slot}/${d.key}`).join(', ') });
  return { fn, ch, def };
}

/** Ensure function/child exist in FuncDesc, in the library's order. */
function ensureChild(p: Project, fnAbi: AbiFunction, chAbi: AbiChild): ChildFunction {
  const list = (p.func.function ??= []);
  let fn = list.find((f) => f.type === fnAbi.type);
  if (!fn) {
    fn = FuncFunctionType.fromObject({ type: fnAbi.type, desc: fnAbi.desc ?? '', child_function: [] }) as unknown as RobotFunction;
    const order = abiFunctions(p).map((f) => f.type);
    const at = list.findIndex((f) => order.indexOf(f.type) > order.indexOf(fnAbi.type));
    list.splice(at < 0 ? list.length : at, 0, fn);
  }
  let ch = fn.child_function.find((c) => c.type === chAbi.type);
  if (!ch) {
    ch = FuncChildType.fromObject({ type: chAbi.type, desc: chAbi.desc ?? '', key: chAbi.key ?? '', attr: [] }) as unknown as ChildFunction;
    const order = (fnAbi.child_function ?? []).map((c) => c.type);
    const at = fn.child_function.findIndex((c) => order.indexOf(c.type) > order.indexOf(chAbi.type));
    fn.child_function.splice(at < 0 ? fn.child_function.length : at, 0, ch);
  }
  return ch;
}

/** Deterministic instance key: base key, then base_NNNNN (the format the vendor tool uses). */
function newKey(existing: Set<string>, base: string, seed: string): string {
  if (!existing.has(base)) return base;
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  for (let i = 0; ; i++) {
    const k = `${base}_${String((h + i * 7919) % 100000).padStart(5, '0')}`;
    if (!existing.has(k)) return k;
  }
}

export interface AddFunctionOptions {
  key?: string;
  /** Stored in place of the variant key (the vendor tool stores an actor's module name there). */
  label?: string;
  /** Instance keys that must not be replaced as placeholders (explicitly requested empty instances). */
  keep?: Set<string>;
  /** Override the library's clone flag (the vendor tool writes false on some instances). */
  clone?: boolean;
  /** For choices with the V2.0 switch: write the instance switched off (default: on). Ignored where there is no switch. */
  enabled?: boolean;
}

/** One kept unknown field holding a varint: the bytes the vendor tool writes (field 12 = 1 is 0x60 0x01). */
function varintField(field: number, value: number): Uint8Array {
  const out: number[] = [];
  for (let v = field * 8; ; v = Math.floor(v / 128)) { if (v < 128) { out.push(v); break; } out.push((v & 0x7f) | 0x80); }
  for (let v = value; ; v = Math.floor(v / 128)) { if (v < 128) { out.push(v); break; } out.push((v & 0x7f) | 0x80); }
  return new Uint8Array(out);
}
/** Write the V2.0 switch fields onto an instance's choice, as the vendor tool does: field 12, then field 13 when on. */
function writeSwitch(combo: FuncComboAttr, on: boolean): void {
  const keep = ((combo as { $unknown?: Uint8Array[] }).$unknown ?? []).filter((c) => {
    const f = [...unknownVarints({ $unknown: [c] }).keys()][0];
    return f !== FUNC_V2_FIELD && f !== FUNC_ON_FIELD;
  });
  (combo as { $unknown?: Uint8Array[] }).$unknown = [...keep, varintField(FUNC_V2_FIELD, 1), ...(on ? [varintField(FUNC_ON_FIELD, 1)] : [])];
}

/** Switch a function instance on or off. Only instances with the V2.0 switch have one; the others are always used. */
export function setFunctionEnabled(p: Project, id: string, on: boolean): void {
  const { attr } = locate(p, id);
  if (!attr.combox_param || !hasFunctionSwitch(attr.combox_param)) throw new EditError('fn.noSwitch', { id });
  writeSwitch(attr.combox_param, on);
  touch(p, 'func');
}

/**
 * Add a function instance of `variant` to `slot` ("function/child"), with parameter values.
 * A parameter-less placeholder instance (e.g. "no safety IO") in that slot is replaced.
 * Returns the instance key.
 */
export function addFunction(p: Project, slot: string, variant: string, params: Record<string, Scalar> = {}, opts: AddFunctionOptions = {}): string {
  // all or nothing: a failure leaves FuncDesc exactly as it was (removed placeholders, new empty containers included)
  const before = encode('func', p.func);
  try {
    return addFunctionOnce(p, slot, variant, params, opts);
  } catch (err) {
    p.func = decode('func', before);
    throw err;
  }
}

function addFunctionOnce(p: Project, slot: string, variant: string, params: Record<string, Scalar>, opts: AddFunctionOptions): string {
  const { fn, ch, def: proto } = findSlot(p, slot, variant);
  const switched = hasFunctionSwitch(rawAbiCombo(p, fn.type, ch.type, proto.key));
  const target = ensureChild(p, fn, ch);
  const fnMsg = p.func.function.find((f) => f.type === fn.type)!;
  const existing = new Set(instances(p).map((i) => i.key));

  let common: Record<string, unknown>;
  if (proto.combox_param) {
    const els = proto.combox_param.custom_combox?.element ?? [];
    const el = els.find((e) => e.key === variant);
    if (!el) throw new EditError('fn.notVariant', { variant, slot, variants: els.map((e) => e.key).join(', ') });
    const choose = (c: AbiCombo) => {
      const options = c.custom_combox?.element ?? [];
      const want = params[c.key];
      if (want !== undefined) {
        const hit = options.find((o) => o.key === String(want));
        if (!hit) throw new EditError('edit.notOption', { value: String(want), key: c.key, options: options.map((o) => o.key).join(', ') });
        return hit;
      }
      return options.find((o) => o.key === c.custom_combox?.default_select) ?? options[0];
    };
    common = { key: '', combox_param: toFuncCombo(proto.combox_param.key, el, choose), clone_enable: !!proto.clone_enable };
  } else {
    if (variant) throw new EditError('fn.noVariants', { slot });
    common = { key: '', type: 'ARRAY_E', array_param: toFuncArray(proto.array_param ?? {}), clone_enable: !!proto.clone_enable };
  }
  const mine = target.attr.filter((a) => defOf(ch, a.key, a.combox_param?.comb_name) === proto);
  const placeholders = mine.filter((a) => {
    const flat: Record<string, Scalar> = {};
    flatParams(a.combox_param, flat);
    return a.combox_param && Object.keys(flat).length === 0;
  });
  // Without clone_enable a slot holds one instance. Choices with the V2.0 switch are the exception: the V2.0 tool writes
  // one instance per variant and switches them on and off (robot 10001: navigation clone_enable false, four instances
  // SLAM/INERTANCE/CODE/VSLAM), so there only a second instance of the same variant is refused.
  const real = mine.filter((a) => !placeholders.includes(a));
  const taken = switched ? real.filter((a) => (a.combox_param?.key ?? '') === (opts.label ?? variant)) : real;
  if (!proto.clone_enable && taken.length > 0) throw new EditError('fn.single', { slot });
  // replace placeholders when a real variant is added
  const isEmpty = !(common.combox_param as { array_attr: { attr_params: unknown[] }[]; combox_attr: unknown[] } | undefined) ||
    ((common.combox_param as { array_attr: { attr_params: unknown[] }[] }).array_attr.every((a) => a.attr_params.length === 0) && (common.combox_param as { combox_attr: unknown[] }).combox_attr.length === 0);
  if (!isEmpty) for (const ph of placeholders) { if (opts.keep?.has(ph.key)) continue; target.attr.splice(target.attr.indexOf(ph), 1); existing.delete(ph.key); }

  if (opts.label && common.combox_param) (common.combox_param as { key: string }).key = opts.label;
  if (opts.clone !== undefined) common.clone_enable = opts.clone;
  // keep the instances of one definition together, in the library's definition order
  const order = (ch.attr ?? []).map((d) => d.key);
  const rank = (a: { key: string; combox_param?: FuncComboAttr }) => order.indexOf(defOf(ch, a.key, a.combox_param?.comb_name)?.key ?? '');
  common.key = opts.key ?? newKey(existing, proto.key, `${slot}|${variant}|${target.attr.length}|${JSON.stringify(params)}`);
  if (existing.has(String(common.key))) {
    const ph = placeholders.find((a) => a.key === common.key && !opts.keep?.has(a.key));
    if (ph) target.attr.splice(target.attr.indexOf(ph), 1);
    // vendor models repeat keys (three navigation instances all "naviUniqueKey"); allowed only when asked for explicitly
    else if (!opts.key) throw new EditError('fn.keyTaken', { key: String(common.key) });
  }
  // proto3 writes an explicitly set false; the vendor tool leaves it out, so do the same
  if (!common.clone_enable) delete common.clone_enable;
  const msg = FuncCommonAttrType.fromObject(common) as unknown as ChildFunction['attr'][number];
  // the library's choice has the V2.0 switch: without its fields the firmware would ignore the new instance
  if (switched && msg.combox_param) writeSwitch(msg.combox_param, opts.enabled !== false);
  const after = target.attr.findIndex((a) => rank(a) > order.indexOf(proto.key));
  target.attr.splice(after < 0 ? target.attr.length : after, 0, msg);
  touch(p, 'func');
  for (const [k, v] of Object.entries(params)) {
    if (proto.combox_param && collectCombos(msg.combox_param).some((c) => c.comb_name === k)) continue; // already chosen
    setParamOn(p, fnMsg, target, msg, k, v);
  }
  return String(common.key);
}

function collectCombos(c: FuncComboAttr | undefined, out: FuncComboAttr[] = []): FuncComboAttr[] {
  if (!c) return out;
  for (const s of c.combox_attr ?? []) { out.push(s); collectCombos(s, out); }
  return out;
}
function collectAttrs(c: FuncComboAttr | undefined, out: FuncAttribute[] = []): FuncAttribute[] {
  if (!c) return out;
  for (const arr of c.array_attr ?? []) out.push(...(arr.attr_params ?? []));
  for (const s of c.combox_attr ?? []) collectAttrs(s, out);
  return out;
}

function locate(p: Project, id: string): { fn: RobotFunction; ch: ChildFunction; attr: ChildFunction['attr'][number] } {
  const m = /^(.*?)(?:#(\d+))?$/.exec(id)!;
  const key = m[1], nth = Number(m[2] ?? 1);
  let n = 0;
  for (const fn of p.func.function ?? []) for (const ch of fn.child_function ?? []) for (const attr of ch.attr ?? []) {
    if (attr.key === key && ++n === nth) return { fn, ch, attr };
  }
  throw new EditError('fn.noInstance', { id });
}

/** Accepted module types of a module-reference parameter, checked against the model. */
export function checkReference(p: Project, accepts: string[] | undefined, moduleName: string): Message | null {
  if (!moduleName || moduleName === 'NONE') return null;
  const m = modules(p).find((x) => nameOf(x.comp) === moduleName);
  if (!m) return { code: 'fn.refMissing', vars: { name: moduleName } };
  if (!accepts?.length) return null;
  const t = `${mainTypeOf(m.comp)}/${subTypeOf(m.comp)}`;
  return accepts.includes(t) ? null : { code: 'fn.refType', vars: { name: moduleName, kind: t, accepts: accepts.join(', ') } };
}

/** Set one parameter (or nested choice) of an instance. Changing a nested choice rebuilds that branch from the library. */
export function setFunctionParam(p: Project, id: string, param: string, value: Scalar): void {
  const { fn, ch, attr } = locate(p, id);
  setParamOn(p, fn, ch, attr, param, value);
}

function setParamOn(p: Project, fn: RobotFunction, ch: ChildFunction, attr: ChildFunction['attr'][number], param: string, value: Scalar): void {
  const key = attr.key;
  const attrs = attr.combox_param ? collectAttrs(attr.combox_param) : attr.array_param?.attr_params ?? [];
  const el = attrs.find((a) => a.key === param);
  if (el) {
    if (valueField(el) === 'string_fix' || el.fixedSource?.length) {
      const err = checkReference(p, el.fixedSource, String(value));
      if (err) throw new EditError(err.code, err.vars);
    }
    setElementValue(el, value, 'func');
    touch(p, 'func');
    return;
  }
  const combo = collectCombos(attr.combox_param).find((c) => c.comb_name === param);
  if (!combo) throw new EditError('fn.noParam', { key, param });
  if (combo.key === String(value)) return;
  // rebuild this branch from the library definition
  const abiCh = abiFunctions(p).find((f) => f.type === fn.type)?.child_function?.find((c) => c.type === ch.type);
  const def = findComboDef(defOf(abiCh, attr.key, attr.combox_param?.comb_name)?.combox_param?.custom_combox?.element ?? [], param);
  const option = def?.custom_combox?.element?.find((e) => e.key === String(value));
  if (!def || !option) throw new EditError('edit.notOption', { value: String(value), key: param, options: (def?.custom_combox?.element ?? []).map((e) => e.key).join(', ') });
  const rebuilt = FuncCommonAttrType.fromObject({ key: 'x', combox_param: toFuncCombo(param, option, (c) => c.custom_combox?.element?.find((e) => e.key === c.custom_combox?.default_select) ?? c.custom_combox?.element?.[0]) }) as unknown as { combox_param: FuncComboAttr };
  Object.assign(combo, rebuilt.combox_param);
  touch(p, 'func');
}

function findComboDef(els: AbiElement[], name: string): AbiCombo | undefined {
  for (const e of els) for (const c of e.combox_attr ?? []) {
    if (c.key === name) return c;
    const deeper = findComboDef(c.custom_combox?.element ?? [], name);
    if (deeper) return deeper;
  }
  return undefined;
}

/** Remove an instance. If the slot becomes empty and the library has a parameter-less variant, that placeholder is put back. */
export function removeFunction(p: Project, key: string): void {
  const { fn, ch, attr } = locate(p, key);
  const abiCh = abiFunctions(p).find((f) => f.type === fn.type)?.child_function?.find((c) => c.type === ch.type);
  const def = defOf(abiCh, attr.key, attr.combox_param?.comb_name);
  ch.attr.splice(ch.attr.indexOf(attr), 1);
  touch(p, 'func');
  const left = ch.attr.filter((a) => defOf(abiCh, a.key, a.combox_param?.comb_name) === def);
  if (def && left.length === 0) {
    const empty = def.combox_param?.custom_combox?.element?.find((e) => paramsOf(e).length === 0);
    // the placeholder configures nothing; in a V2.0 file it is written switched off so the firmware creates nothing
    if (empty) addFunction(p, slotId(fn.type, ch.type, def.key, abiCh?.attr?.length ?? 1), empty.key, {}, { key: def.key, enabled: false });
  }
}

/** Rebuild an instance from the library with its own variant and values (used by tests to prove fidelity). */
export function rebuildPlain(p: Project, inst: Instance): Record<string, unknown> {
  const { def: proto } = findSlot(p, inst.slot, inst.variant);
  if (proto.combox_param) {
    const el = proto.combox_param.custom_combox!.element!.find((e) => e.key === inst.variant);
    if (!el) throw new EditError('fn.notLibrary', { variant: inst.variant });
    const choose = (c: AbiCombo) => c.custom_combox?.element?.find((o) => o.key === inst.params[c.key]) ?? c.custom_combox?.element?.[0];
    const combo = toFuncCombo(proto.combox_param.key, el, choose);
    if (inst.label) combo.key = inst.label;
    return { key: inst.key, combox_param: combo, clone_enable: !!proto.clone_enable };
  }
  return { key: inst.key, type: 'ARRAY_E', array_param: toFuncArray(proto.array_param ?? {}), clone_enable: !!proto.clone_enable };
}

/** The obstacle-avoidance envelope (safetyAbility/safetyRound, variant BOX_ROUND): a box in the vehicle frame (mm, x forward, y left, z up). */
export interface SafetyBox {
  /** Function instance id. */
  id: string;
  center: { x: number; y: number; z: number };
  /** Size along x / y / z. */
  length: number;
  width: number;
  height: number;
  /** boxUsage option key and its library description, when set. */
  usage?: string;
  usageDesc?: string;
}

const SAFETY_ROUND_SLOT = 'safetyAbility/safetyRound';
/** The model's "unset" integer (INT32_MIN), written by templates that never had the box filled in. */
const UNSET_INT = -2147483648;

/**
 * Obstacle-avoidance boxes of the model. A box is left out when any of its six numbers is missing or unset,
 * or when a size is not positive, so nothing is drawn from placeholder values.
 */
export function safetyBoxes(p: Project): SafetyBox[] {
  const lib = slots(p).find((s) => s.slot === SAFETY_ROUND_SLOT);
  const out: SafetyBox[] = [];
  for (const i of instances(p)) {
    if (i.slot !== SAFETY_ROUND_SLOT) continue;
    const specs = lib?.variants.find((v) => v.key === i.variant)?.params ?? [];
    // look keys up case-insensitively: the library spells them boxLength / boxwidth / boxheight
    const num = (key: string): number | undefined => {
      const k = Object.keys(i.params).find((x) => x.toLowerCase() === key.toLowerCase());
      const v = k === undefined ? undefined : Number(i.params[k]);
      return v === undefined || !Number.isFinite(v) || v === UNSET_INT ? undefined : v;
    };
    const [x, y, z, length, width, height] = ['centerX', 'centerY', 'centerZ', 'boxLength', 'boxWidth', 'boxHeight'].map(num);
    if ([x, y, z, length, width, height].some((v) => v === undefined) || length! <= 0 || width! <= 0 || height! <= 0) continue;
    const usage = i.params.boxUsage !== undefined && i.params.boxUsage !== '' ? String(i.params.boxUsage) : undefined;
    const usageDesc = usage ? specs.find((s) => s.key === 'boxUsage')?.options?.find((o) => o.key === usage)?.desc || undefined : undefined;
    out.push({ id: i.id, center: { x: x!, y: y!, z: z! }, length: length!, width: width!, height: height!, ...(usage ? { usage } : {}), ...(usageDesc ? { usageDesc } : {}) });
  }
  return out;
}
