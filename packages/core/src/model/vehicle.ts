/**
 * Vehicle-level views over a model: identity and size, drive trains, and layout geometry (absolute poses, shapes,
 * lidar fields of view). Everything is derived from the model's own data; nothing is looked up by module name.
 */
import type { Project } from '../codec/cmodel';
import { DataType } from '../proto/index';
import {
  findModule, get, interfacesOf, links, mainTypeOf, modules, nameOf, poseOf, productOf, rows, shapeOf,
  subTypeOf, uuidOf, vendorOf, type AttrRow, type ModuleRef, type Pose,
} from './view';

/* ───────── identity and size ───────── */

export interface VehicleSummary {
  chassis?: ModuleRef;
  /** chassis sub-type, e.g. diffChassis / steerChassis */
  driveType?: string;
  vendor?: string;
  product?: string;
  version?: string;
  materialCode?: string;
  /** chassis outline, mm */
  size?: { l: number; w: number; h: number };
  modules: number;
  enabled: number;
  /** module count per main type, largest first */
  byType: { type: string; count: number }[];
  wheels: number;
}

export function vehicleSummary(p: Project): VehicleSummary {
  const mods = modules(p);
  const chassis = mods.find((m) => mainTypeOf(m.comp) === 'chassis');
  const counts = new Map<string, number>();
  for (const m of mods) counts.set(mainTypeOf(m.comp), (counts.get(mainTypeOf(m.comp)) ?? 0) + 1);
  const shape = chassis ? shapeOf(chassis.comp) : undefined;
  const str = (path: string) => {
    const v = chassis ? get(chassis.comp, path) : undefined;
    return v === undefined || v === '' ? undefined : String(v);
  };
  return {
    chassis,
    driveType: chassis ? subTypeOf(chassis.comp) : undefined,
    vendor: chassis ? vendorOf(chassis.comp) || undefined : undefined,
    product: chassis ? productOf(chassis.comp) || undefined : undefined,
    version: str('general/version_info'),
    materialCode: str('general/material_code'),
    size: shape ? { l: shape.l, w: shape.w, h: shape.h } : undefined,
    modules: mods.length,
    enabled: mods.filter((m) => !m.comp.bool_disable).length,
    byType: [...counts].map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count || a.type.localeCompare(b.type)),
    wheels: counts.get('driveWheel') ?? 0,
  };
}

/* ───────── drive trains ───────── */

export interface DrivePart {
  /** the wheel parameter that names this module (e.g. relateMotor, relatedEncode) */
  role: string;
  path: string;
  module?: ModuleRef;
  /** the name written in the parameter (kept even when no such module exists) */
  name: string;
  /** modules wired directly to this part (e.g. the motor's driver), with the ports used */
  wired: { module: ModuleRef; via: string }[];
}
export interface DriveTrain {
  wheel: ModuleRef;
  parts: DrivePart[];
  /** the wheel's own private parameters (radius, ratios, …) */
  params: AttrRow[];
}

/** Every drive wheel with the modules its live module references name, and what those are wired to. */
export function driveTrains(p: Project): DriveTrain[] {
  const allLinks = links(p);
  const wiredTo = (m: ModuleRef) => allLinks.flatMap((l) => {
    if (l.a.module.comp === m.comp && l.b.module.comp !== m.comp) return [{ module: l.b.module, via: `${l.a.iface.key}↔${l.b.iface.key}` }];
    if (l.b.module.comp === m.comp && l.a.module.comp !== m.comp) return [{ module: l.a.module, via: `${l.b.iface.key}↔${l.a.iface.key}` }];
    return [];
  });
  return modules(p).filter((m) => mainTypeOf(m.comp) === 'driveWheel').map((wheel) => {
    const parts: DrivePart[] = [];
    for (const r of rows(wheel.comp)) {
      if (r.el.type !== DataType.FIXED_E) continue;
      const name = r.el.string_fix ?? '';
      if (!name || name === 'FIXED_RELATED_NONE') continue;
      const module = findModule(p, name);
      // only point-to-point wiring (power, encoder, IO): bus ports reach the controller and every other node
      const wired = module ? wiredTo(module).filter((w) => !isBus(w.via)) : [];
      parts.push({ role: r.key, path: r.path, module, name, wired });
    }
    return { wheel, parts, params: rows(wheel.comp).filter((r) => r.section === 'private' && r.el.type !== DataType.FIXED_E) };
  });
}

/**
 * The parts that drive the wheel: motors it names, except a steer wheel's steering motor (relateRotMotor; the vendor
 * lists it before relateWalkMotor). Differential wheels name relateMotor, double units relateLeft/RightMotor.
 */
export function drivingMotorParts(t: DriveTrain): DrivePart[] {
  return t.parts.filter((part) => part.module && /motor/i.test(part.role) && !/rotmotor|steermotor/i.test(part.role));
}

const BUS = /^(CAN|ETH|RS485|RS232|RS422|SERIAL|UART|USB)_?\d*/;
const isBus = (via: string) => via.split('↔').some((k) => BUS.test(k));

/* ───────── layout ───────── */

export interface Fov {
  /** degrees relative to the sensor's heading (counter-clockwise positive) */
  start: number;
  end: number;
  /** the part of the scan actually used, when the model narrows it */
  usedStart?: number;
  usedEnd?: number;
  /** range in mm at 90 % and at 10 % reflectivity, when the model states them */
  range90?: number;
  range10?: number;
}
export interface LayoutItem {
  module: ModuleRef;
  name: string;
  type: string;
  subType: string;
  shape?: { kind: 'box' | 'cylinder' | 'sphere'; l: number; w: number; h: number };
  /** pose in the vehicle frame (parents composed), mm and degrees; x forward, y left, z up */
  pose: Pose;
  placed: boolean;
  enabled: boolean;
  fov?: Fov;
  /** wheel radius in mm when stated by the module's parameters (e.g. driveWheel.wheelRadius) */
  wheelRadius?: number;
  /** geometric centre offset relative to pose in mm (e.g. asymmetric chassis headOffset/tailOffset around motion centre, and ground-rested chassis height) */
  boxOffset?: { x: number; y: number; z: number };
}

const rad = (d: number) => (d * Math.PI) / 180;

/** Absolute pose: the module's pose composed with its parents' (yaw-only composition, as the vendor models use). */
export function absolutePose(p: Project, m: ModuleRef, seen = new Set<string>()): Pose {
  const own = poseOf(m.comp);
  const parent = own.parentUuid && own.parentUuid !== uuidOf(m.comp) ? findModule(p, own.parentUuid) : undefined;
  if (!parent || seen.has(uuidOf(m.comp))) return own;
  seen.add(uuidOf(m.comp));
  const base = absolutePose(p, parent, seen);
  const c = Math.cos(rad(base.yaw)), s = Math.sin(rad(base.yaw));
  return {
    ...own,
    x: base.x + own.x * c - own.y * s,
    y: base.y + own.x * s + own.y * c,
    z: base.z + own.z,
    yaw: base.yaw + own.yaw,
    roll: base.roll + own.roll,
    pitch: base.pitch + own.pitch,
  };
}

/** Field of view from a scanning sensor's live parameters (only the selected usage mode counts). */
export function fovOf(m: ModuleRef): Fov | undefined {
  const live = rows(m.comp);
  const num = (key: string): number | undefined => {
    const r = live.find((x) => x.key === key);
    return r && typeof r.value === 'number' ? r.value : undefined;
  };
  const span = (a?: number, b?: number) => (a !== undefined && b !== undefined && a !== b ? { a, b } : undefined);
  // vendor models sometimes leave the nominal range at 0…0 and fill in only the range actually used
  const nominal = span(num('scanRangeHorizonStart'), num('scanRangeHorizonEnd'));
  const used = span(num('actualScanRangeHorizonStart'), num('actualScanRangeHorizonEnd'));
  const range = nominal ?? used;
  if (!range) return undefined;
  const unit = (key: string) => live.find((x) => x.key === key)?.unit;
  const mm = (key: string) => {
    const v = num(key);
    return v === undefined || v <= 0 ? undefined : unit(key) === 'm' ? v * 1000 : v;
  };
  return {
    start: range.a, end: range.b,
    ...(nominal && used ? { usedStart: used.a, usedEnd: used.b } : {}),
    range90: mm('scanDistence@90%'),
    range10: mm('scanDistence@10%'),
  };
}

export function layoutItems(p: Project): LayoutItem[] {
  return modules(p).map((m) => {
    const own = poseOf(m.comp);
    const live = rows(m.comp);
    const numMm = (keys: string[]): number | undefined => {
      for (const k of keys) {
        const r = live.find((x) => x.key === k);
        if (r && typeof r.value === 'number' && Number.isFinite(r.value)) {
          return r.unit === 'm' ? r.value * 1000 : r.value;
        }
      }
      return undefined;
    };
    const wr = numMm(['wheelRadius']);
    const wheelRadius = wr !== undefined && wr > 0 ? wr : undefined;
    const type = mainTypeOf(m.comp);
    const shape = shapeOf(m.comp);
    let boxOffset: { x: number; y: number; z: number } | undefined;
    if (type === 'chassis' && shape) {
      const head = numMm(['headOffset(Idle)', 'headOffset (Full Load)']);
      const tail = numMm(['tailOffset(Idle)', 'tailOffset (Full Load)']);
      const left = numMm(['leftOffset(Idle)', 'leftOffset (Full Load)']);
      const right = numMm(['rightOffset(Idle)', 'rightOffset (Full Load)']);
      const ox = head !== undefined && tail !== undefined ? (head - tail) / 2 : 0;
      const oy = left !== undefined && right !== undefined ? (left - right) / 2 : 0;
      const oz = !own.hasPose && own.z === 0 ? shape.h / 2 : 0;
      if (ox !== 0 || oy !== 0 || oz !== 0) boxOffset = { x: ox, y: oy, z: oz };
    }
    return {
      module: m,
      name: nameOf(m.comp),
      type,
      subType: subTypeOf(m.comp),
      shape,
      pose: absolutePose(p, m),
      placed: own.hasPose,
      enabled: !m.comp.bool_disable,
      fov: fovOf(m),
      ...(wheelRadius !== undefined ? { wheelRadius } : {}),
      ...(boxOffset ? { boxOffset } : {}),
    };
  });
}

/** Ports of a module with their link state and main parameters, for the interface matrix. */
export interface PortRow {
  module: ModuleRef;
  key: string;
  type: string;
  uuid: string;
  linked: string[];
  params: AttrRow[];
}
export function portRows(p: Project): PortRow[] {
  const allLinks = links(p);
  return modules(p).flatMap((m) => interfacesOf(m.comp).map((iface) => ({
    module: m,
    key: iface.key,
    type: iface.type,
    uuid: iface.interface_uuid,
    linked: allLinks.flatMap((l) => (l.a.iface === iface ? [`${nameOf(l.b.module.comp)}.${l.b.iface.key}`] : l.b.iface === iface ? [`${nameOf(l.a.module.comp)}.${l.a.iface.key}`] : [])),
    params: rows(m.comp).filter((r) => r.path.startsWith(`if/${iface.key}/param/`)),
  })));
}

