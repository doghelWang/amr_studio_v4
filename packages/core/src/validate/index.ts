/**
 * Validation. One table of rules (id, level, scope, title); each rule is a pure function of the project.
 * Findings always name the module and, where it applies, the parameter path.
 */
import type { Project } from '../codec/cmodel';
import { checkReference, instances } from '../functions/index';
import { compatiblePorts } from '../model/edit';
import { DataType } from '../proto/index';
import { absolutePose, drivingMotorParts, driveTrains, fovOf } from '../model/vehicle';
import {
  bindings, buses, get, getNum, ifaceValue, interfacesOf, links, mainTypeOf, modules, nameOf, portIndex, portLabel,
  poseOf, rows, subTypeOf, uuidOf, type ModuleRef, type Port,
} from '../model/view';
import { messageOf, say, type MessageCode, type MessageVars } from '../messages';

export type Level = 'error' | 'warning' | 'info';
export type Scope = 'file' | 'field' | 'topology' | 'vehicle';
export interface Finding {
  rule: string; level: Level; scope: Scope; module?: string; path?: string;
  /** English text; `code` and `vars` let a UI render it in another language */
  message: string; code: MessageCode; vars: MessageVars;
}
export interface Rule { id: string; level: Level; scope: Scope; title: string; check: (ctx: Ctx) => Omit<Finding, 'rule' | 'level' | 'scope'>[] }

interface Ctx { p: Project; mods: ModuleRef[] }
type Out = Omit<Finding, 'rule' | 'level' | 'scope'>[];

const isMotor = (m: ModuleRef) => /motor$/i.test(subTypeOf(m.comp));
const isLaser = (m: ModuleRef) => /laser/i.test(subTypeOf(m.comp));
const deg = (r: number) => (r * Math.PI) / 180;
const fmt = (n: number) => (Math.abs(n) >= 100 ? n.toFixed(0) : n.toFixed(1));
/** First live row whose path matches, as a number. */
const numAt = (m: ModuleRef, re: RegExp): number | undefined => {
  const r = rows(m.comp).find((x) => re.test(x.path));
  return r && r.value !== '' ? Number(r.value) : undefined;
};

export const RULES: Rule[] = [
  /* ───── file ───── */
  {
    id: 'file.integrity', level: 'warning', scope: 'file', title: 'Archive is consistent with ModelFileDesc.json',
    check: ({ p }) => p.loadMessages.map((m) => say(m.code, m.vars)),
  },
  {
    // fields the vendor tool wrote that proto/*.proto does not define: kept byte for byte, but not understood
    // (the V2.0 function switch, Message_ComboAttr #12/#13, is understood and not listed)
    id: 'file.unknownFields', level: 'info', scope: 'file', title: 'Every field in the model files is known',
    check: ({ p }) => {
      const out: Out = [];
      for (const kind of ['comp', 'func', 'abi'] as const) {
        const counts = new Map<string, number>();
        const walk = (v: unknown): void => {
          if (!v || typeof v !== 'object' || ArrayBuffer.isView(v)) return;
          if (Array.isArray(v)) { v.forEach(walk); return; }
          const unknown = (v as { $unknown?: Uint8Array[] }).$unknown;
          if (unknown) {
            // the type name from the generated class (stable under minification, unlike constructor.name)
            const ctor = (v as object).constructor as { getTypeUrl?: (prefix: string) => string };
            const type = ctor.getTypeUrl ? ctor.getTypeUrl('').replace(/^\/[^.]*\./, '') : '?';
            const switchFields = type === 'Message_ComboAttr' && kind !== 'comp';
            for (const chunk of unknown) {
              let tag = 0, sh = 0, i = 0, b: number;
              do { b = chunk[i++]; tag += (b & 0x7f) * 2 ** sh; sh += 7; } while (b & 0x80 && i < chunk.length);
              const field = Math.floor(tag / 8);
              if (switchFields && (field === 12 || field === 13)) continue;
              const k = `${type} #${field}`;
              counts.set(k, (counts.get(k) ?? 0) + 1);
            }
          }
          for (const [k, x] of Object.entries(v)) if (k !== '$unknown') walk(x);
        };
        walk(p[kind]);
        if (counts.size) out.push(say('file.unknownFields', { file: p.files[kind] ?? kind, fields: [...counts].map(([k, n]) => `${k} ×${n}`).join(', ') }));
      }
      return out;
    },
  },
  {
    id: 'file.empty', level: 'info', scope: 'file', title: 'Model contains modules',
    check: ({ mods }) => (mods.length ? [] : [say('file.empty')]),
  },

  /* ───── field ───── */
  {
    id: 'field.range', level: 'error', scope: 'field', title: 'Value is inside its declared range',
    check: ({ mods }) => {
      const out: Out = [];
      for (const m of mods) {
        const live = new Set(interfacesOf(m.comp).filter((i) => i.linked_interface_uuid.length).map((i) => i.key));
        for (const r of rows(m.comp)) {
          if (typeof r.value !== 'number' || r.min === undefined || r.max === undefined) continue;
          if (r.max <= r.min) continue; // 0…0 and similar are placeholders, not ranges
          if (r.section === 'interface' && !live.has(r.group)) continue; // unconnected ports carry template defaults
          if (r.value < r.min || r.value > r.max) {
            const where = r.section === 'interface' ? `${r.group}: ` : '';
            out.push({ module: nameOf(m.comp), path: r.path, ...say('field.range', { where, label: r.desc || r.key, value: String(r.value), min: r.min!, max: r.max! }) });
          }
        }
      }
      return out;
    },
  },
  {
    id: 'field.required', level: 'warning', scope: 'field', title: 'Required parameter is filled in',
    check: ({ mods }) => {
      const out: Out = [];
      for (const m of mods) for (const r of rows(m.comp)) {
        if (r.required && r.value === '' && r.type !== 'bool') out.push({ module: nameOf(m.comp), path: r.path, ...say('field.required', { label: r.desc || r.key }) });
      }
      return out;
    },
  },
  {
    id: 'field.option', level: 'error', scope: 'field', title: 'Selection is one of the offered options',
    check: ({ mods }) => {
      const out: Out = [];
      for (const m of mods) for (const r of rows(m.comp)) {
        if (r.type !== 'combo' || !r.options?.length || r.key === 'parentNodeUuid') continue;
        if (!r.options.some((o) => o.key === r.value)) out.push({ module: nameOf(m.comp), path: r.path, ...say('field.option', { label: r.desc || r.key, value: String(r.value) }) });
      }
      return out;
    },
  },
  {
    id: 'field.identity', level: 'info', scope: 'field', title: 'Vendor and model are recorded',
    check: ({ mods }) => mods
      .filter((m) => !get(m.comp, 'general/vender_name') && !get(m.comp, 'general/module_dsc_type') && !/chassis|wheel|carrier/i.test(subTypeOf(m.comp)))
      .map((m) => ({ module: nameOf(m.comp), path: 'general/vender_name', ...say('field.identity') })),
  },

  /* ───── topology ───── */
  {
    id: 'module.unique', level: 'error', scope: 'topology', title: 'Module names and UUIDs are unique',
    check: ({ mods }) => {
      const out: Out = [];
      for (const [label, f] of [['name', nameOf], ['UUID', uuidOf]] as const) {
        const seen = new Map<string, number>();
        for (const m of mods) seen.set(f(m.comp), (seen.get(f(m.comp)) ?? 0) + 1);
        for (const [v, n] of seen) if (n > 1 && v) out.push({ module: label === 'name' ? v : undefined, ...say(label === 'name' ? 'module.uniqueName' : 'module.uniqueUuid', { n, value: v }) });
      }
      return out;
    },
  },
  {
    // The vendor client reads only a flat list of module groups (every vendor model is flat); nesting is expressed
    // through struct/parentNodeUuid instead.
    id: 'tree.flat', level: 'error', scope: 'topology', title: 'Module groups are not nested',
    check: ({ p }) => p.comp.more_module_info.filter((g) => g.more_module_info.length > 0)
      .map((g) => ({ module: g.module_group_name, ...say('tree.flat', { group: g.module_group_name, n: g.more_module_info.length }) })),
  },
  {
    // The parent reference is a COMBOX whose type_key holds the parent's UUID (as in every vendor model).
    id: 'struct.parentType', level: 'error', scope: 'field', title: 'Parent reference is stored as a selection',
    check: ({ mods }) => mods.flatMap((m) => (m.comp.struct_param?.extend_params ?? [])
      .filter((e) => e.key === 'parentNodeUuid' && e.type !== DataType.COMBOX)
      .map(() => ({ module: nameOf(m.comp), path: 'struct/parentNodeUuid', ...say('struct.parentType') }))),
  },
  {
    // DATA_FIXED_E component parameters name another module (a wheel's relateMotor, a steer wheel's relatedEncode).
    // Only live parameters count; empty and FIXED_RELATED_NONE mean "not set".
    id: 'module.reference', level: 'error', scope: 'topology', title: 'Module references resolve to a module of an accepted type',
    check: ({ mods }) => {
      const byName = new Map(mods.map((m) => [nameOf(m.comp), m]));
      return mods.flatMap((m) => rows(m.comp).filter((r) => r.el.type === DataType.FIXED_E).flatMap((r) => {
        const v = r.el.string_fix;
        if (!v || v === 'FIXED_RELATED_NONE') return [];
        const target = byName.get(v);
        if (!target) return [{ module: nameOf(m.comp), path: r.path, ...say('module.reference.missing', { param: r.key, target: v }) }];
        const kind = `${mainTypeOf(target.comp)}/${subTypeOf(target.comp)}`;
        if (r.el.fixed_source.length && !r.el.fixed_source.includes(kind)) {
          return [{ module: nameOf(m.comp), path: r.path, ...say('module.reference.type', { param: r.key, target: v, kind, accepts: r.el.fixed_source.join(', ') }) }];
        }
        // an enabled module that depends on a disabled one: the firmware creates it but it cannot work
        // (robot 10003: lifter -> servoDriver motor-lift, disabled; the lift never initialised)
        if (!m.comp.bool_disable && target.comp.bool_disable) {
          return [{ module: nameOf(m.comp), path: r.path, ...say('module.reference.disabled', { param: r.key, target: v }) }];
        }
        return [];
      }));
    },
  },
  {
    id: 'module.parent', level: 'error', scope: 'topology', title: 'Parent module exists',
    check: ({ mods }) => {
      const ids = new Set(mods.map((m) => uuidOf(m.comp)));
      return mods.filter((m) => poseOf(m.comp).parentUuid && !ids.has(poseOf(m.comp).parentUuid))
        .map((m) => ({ module: nameOf(m.comp), path: 'struct/parentNodeUuid', ...say('module.parent') }));
    },
  },
  {
    id: 'link.self', level: 'error', scope: 'topology', title: 'A port is not linked to itself or to its own module',
    check: ({ p, mods }) => {
      const idx = portIndex(p);
      const out: Out = [];
      for (const m of mods) for (const iface of interfacesOf(m.comp)) {
        // a controller's ETH ports are bridged by its on-board switch: vendor models link them to each other and list
        // each one's own UUID (only ever on mainCPU, in every vendor and robot file); any other module may not
        if (iface.type === 'ETH' && mainTypeOf(m.comp) === 'mainCPU') continue;
        const own: string[] = [];
        let self = false;
        for (const u of new Set(iface.linked_interface_uuid)) {
          if (u === iface.interface_uuid) self = true;
          else if (idx.get(u)?.module.comp === m.comp) own.push(idx.get(u)!.iface.key);
        }
        if (self) out.push({ module: nameOf(m.comp), path: `if/${iface.key}`, ...say('link.self', { port: iface.key }) });
        if (own.length) out.push({ module: nameOf(m.comp), path: `if/${iface.key}`, ...say('link.own', { port: iface.key, ports: own.join(', ') }) });
      }
      return out;
    },
  },
  {
    id: 'link.dangling', level: 'error', scope: 'topology', title: 'Linked port exists',
    check: ({ p, mods }) => {
      const idx = portIndex(p);
      const out: Out = [];
      for (const m of mods) for (const iface of interfacesOf(m.comp)) {
        const missing = iface.linked_interface_uuid.filter((u) => !idx.has(u)).length;
        if (missing) out.push({ module: nameOf(m.comp), path: `if/${iface.key}`, ...say('link.dangling', { port: iface.key, n: missing }) });
      }
      return out;
    },
  },
  {
    id: 'link.duplicate', level: 'info', scope: 'topology', title: 'A link is recorded once',
    check: ({ mods }) => {
      const out: Out = [];
      for (const m of mods) for (const iface of interfacesOf(m.comp)) {
        if (new Set(iface.linked_interface_uuid).size !== iface.linked_interface_uuid.length) out.push({ module: nameOf(m.comp), path: `if/${iface.key}`, ...say('link.duplicate', { port: iface.key }) });
      }
      return out;
    },
  },
  {
    id: 'link.reciprocal', level: 'warning', scope: 'topology', title: 'Links are recorded on both ends',
    check: ({ p }) => links(p).filter((l) => !l.reciprocal)
      .map((l) => ({ module: nameOf(l.a.module.comp), path: `if/${l.a.iface.key}`, ...say('link.reciprocal', { a: portLabel(l.a), b: portLabel(l.b) }) })),
  },
  {
    id: 'link.type', level: 'error', scope: 'topology', title: 'Linked ports are compatible',
    check: ({ p }) => {
      return links(p).filter((l) => l.a.module.comp !== l.b.module.comp && !compatiblePorts(l.a.iface.type, l.b.iface.type))
        .map((l) => ({ module: nameOf(l.a.module.comp), path: `if/${l.a.iface.key}`, ...say('link.type', { a: portLabel(l.a), typeA: l.a.iface.type, b: portLabel(l.b), typeB: l.b.iface.type }) }));
    },
  },
  {
    id: 'can.nodeId', level: 'error', scope: 'topology', title: 'CANopen node IDs are unique on a bus',
    check: ({ p }) => {
      const out: Out = [];
      const canopen = (pt: Port) => /CANOPEN/i.test(String(ifaceValue(pt.iface, 'protocol') ?? ''));
      for (const bus of buses(p).filter((b) => b.type === 'CAN')) {
        const byId = new Map<number, Port[]>();
        for (const pt of bus.ports.filter(canopen)) {
          const id = ifaceValue(pt.iface, 'nodeId');
          if (id === undefined || id === '') continue;
          byId.set(Number(id), [...(byId.get(Number(id)) ?? []), pt]);
        }
        for (const [id, all] of byId) {
          // the controller's own port is checked by can.controllerNodeId: the firmware does not use its node ID
          const ports = all.filter((pt) => mainTypeOf(pt.module.comp) !== 'mainCPU');
          if (ports.length > 1) out.push({ module: nameOf(ports[0].module.comp), path: `if/${ports[0].iface.key}/param/nodeId`, ...say('can.nodeId', { id, ports: ports.map(portLabel).join(', ') }) });
        }
      }
      return out;
    },
  },
  {
    // Robots 10001/10003 (controller CAN_2 = 1, driver-L = 1): at boot the firmware configures the bus from the devices
    // only (IO module 110, drives 1, 2, 3); the controller's node ID is never used and drive 1 stayed online.
    // Vendor models give the controller 1 (mq-q3) or 127 (modelset), so a clash is worth a note, not an error.
    id: 'can.controllerNodeId', level: 'info', scope: 'topology', title: "The controller's own CANopen node ID differs from its devices'",
    check: ({ p }) => {
      const out: Out = [];
      const canopen = (pt: Port) => /CANOPEN/i.test(String(ifaceValue(pt.iface, 'protocol') ?? ''));
      for (const bus of buses(p).filter((b) => b.type === 'CAN')) {
        const ports = bus.ports.filter(canopen);
        for (const c of ports.filter((pt) => mainTypeOf(pt.module.comp) === 'mainCPU')) {
          const id = ifaceValue(c.iface, 'nodeId');
          if (id === undefined || id === '') continue;
          const same = ports.filter((pt) => pt !== c && mainTypeOf(pt.module.comp) !== 'mainCPU' && Number(ifaceValue(pt.iface, 'nodeId')) === Number(id));
          if (same.length) out.push({ module: nameOf(c.module.comp), path: `if/${c.iface.key}/param/nodeId`, ...say('can.controllerNodeId', { id: Number(id), port: portLabel(c), ports: same.map(portLabel).join(', ') }) });
        }
      }
      return out;
    },
  },
  {
    id: 'can.terminator', level: 'info', scope: 'topology', title: 'A CAN bus has at most two terminators',
    check: ({ p }) => {
      const out: Out = [];
      for (const bus of buses(p).filter((b) => b.type === 'CAN')) {
        const withR = bus.ports.filter((pt) => /HAVE/i.test(String(ifaceValue(pt.iface, 'resistor') ?? '')) && !/NO|NONE|WITHOUT/i.test(String(ifaceValue(pt.iface, 'resistor'))));
        if (bus.ports.length >= 3 && withR.length > 2) {
          out.push({ module: nameOf(bus.ports[0].module.comp), path: `if/${bus.ports[0].iface.key}/param/resistor`, ...say('can.terminator', { n: withR.length, total: bus.ports.length, ports: withR.map(portLabel).join(', ') }) });
        }
      }
      return out;
    },
  },
  {
    id: 'bus.settings', level: 'warning', scope: 'topology', title: 'Both ends of a link use the same bus settings',
    check: ({ p }) => {
      const out: Out = [];
      for (const l of links(p)) for (const key of ['baudrate', 'protocol', 'dataBits', 'stopBits', 'parity']) {
        const a = ifaceValue(l.a.iface, key), b = ifaceValue(l.b.iface, key);
        if (a === undefined || b === undefined || a === '' || b === '' || a === b) continue;
        // a master may list several protocols (A&B); the link is fine when one side's set contains the other's
        const sa = String(a).split('&'), sb = String(b).split('&');
        if (sa.every((x) => sb.includes(x)) || sb.every((x) => sa.includes(x))) continue;
        {
          out.push({ module: nameOf(l.a.module.comp), path: `if/${l.a.iface.key}/param/${key}`, ...say('bus.settings', { key, a: portLabel(l.a), va: String(a), b: portLabel(l.b), vb: String(b) }) });
        }
      }
      return out;
    },
  },
  {
    id: 'net.ip', level: 'error', scope: 'topology', title: 'IP addresses are unique',
    check: ({ p }) => {
      const byIp = new Map<string, Port[]>();
      for (const pt of portIndex(p).values()) {
        const ip = String(ifaceValue(pt.iface, 'ip') ?? '');
        if (ip) byIp.set(ip, [...(byIp.get(ip) ?? []), pt]);
      }
      return [...byIp].filter(([, ports]) => new Set(ports.map((x) => x.module.comp)).size > 1)
        .map(([ip, ports]) => ({ module: nameOf(ports[0].module.comp), path: `if/${ports[0].iface.key}/param/ip`, ...say('net.ip', { ip, ports: ports.map(portLabel).join(', ') }) }));
    },
  },
  {
    id: 'net.controllerIp', level: 'info', scope: 'topology', title: 'Controller network port has an address',
    check: ({ p }) => {
      const out: Out = [];
      for (const pt of portIndex(p).values()) {
        if (pt.iface.type !== 'ETH' || mainTypeOf(pt.module.comp) !== 'mainCPU') continue;
        const peers = pt.iface.linked_interface_uuid.filter((u) => u !== pt.iface.interface_uuid);
        if (peers.length && ifaceValue(pt.iface, 'ip') === '') out.push({ module: nameOf(pt.module.comp), path: `if/${pt.iface.key}/param/ip`, ...say('net.controllerIp', { port: portLabel(pt) }) });
      }
      return out;
    },
  },
  /* ───── vehicle ───── */
  {
    id: 'vehicle.controller', level: 'error', scope: 'vehicle', title: 'Vehicle has a main controller',
    check: ({ mods }) => (mods.length && !mods.some((m) => !m.comp.bool_disable && mainTypeOf(m.comp) === 'mainCPU') ? [say('vehicle.controller')] : []),
  },
  {
    id: 'vehicle.battery', level: 'warning', scope: 'vehicle', title: 'Vehicle has a battery',
    check: ({ mods }) => (mods.length && !mods.some((m) => !m.comp.bool_disable && mainTypeOf(m.comp) === 'battery') ? [say('vehicle.battery')] : []),
  },
  {
    id: 'vehicle.estop', level: 'warning', scope: 'vehicle', title: 'An emergency stop is bound to the safety function',
    check: ({ p, mods }) => (mods.length && !bindings(p).some((b) => b.enabled && /emc|emerg|estop/i.test(b.key) && b.module && b.module !== 'NONE') ? [say('vehicle.estop')] : []),
  },
  {
    id: 'func.binding', level: 'error', scope: 'vehicle', title: 'Function bindings point at existing modules',
    check: ({ p, mods }) => {
      if (!mods.length) return [];
      const names = new Set(mods.map((m) => nameOf(m.comp)));
      return bindings(p).filter((b) => b.module && b.module !== 'NONE' && !names.has(b.module))
        .map((b) => ({ path: `${b.func}/${b.child}/${b.key}`, ...say('func.binding', { child: b.childDesc || b.child, key: b.key, module: b.module }) }));
    },
  },
  {
    // V2.0 files switch instances on and off; a switched-off instance that names a module is easy to mistake for a used one
    id: 'func.switchedOff', level: 'info', scope: 'vehicle', title: 'Function instances that name a module are switched on',
    check: ({ p }) => {
      const seen = new Set<string>();
      return bindings(p).filter((b) => !b.enabled && b.module && b.module !== 'NONE' && b.module !== 'FIXED_RELATED_NONE')
        .filter((b) => { const k = `${b.func}/${b.child}/${b.attrKey}/${b.module}`; return !seen.has(k) && !!seen.add(k); })
        .map((b) => ({ module: b.module, path: `${b.func}/${b.child}/${b.attrKey}`, ...say('func.switchedOff', { child: b.childDesc || b.child, key: b.attrKey, module: b.module }) }));
    },
  },
  {
    id: 'func.slotType', level: 'error', scope: 'vehicle', title: 'Function slots hold modules of an accepted type',
    check: ({ p, mods }) => {
      if (!mods.length) return [];
      const out: Out = [];
      for (const b of bindings(p)) {
        const err = checkReference(p, b.el.fixedSource, b.module);
        if (err && err.code !== 'fn.refMissing') out.push({ module: b.module, path: `${b.func}/${b.child}/${b.key}`, ...say('func.slotType', { child: b.childDesc || b.child, detail: err }) });
      }
      return out;
    },
  },
  {
    id: 'drive.reachable', level: 'error', scope: 'topology', title: 'Every bus device of the drive train is reachable from the main controller',
    check: ({ p, mods }) => {
      const out: Out = [];
      const onControllerBus = new Set<ModuleRef['comp']>();
      for (const bus of buses(p)) if (bus.ports.some((pt) => mainTypeOf(pt.module.comp) === 'mainCPU')) for (const pt of bus.ports) onControllerBus.add(pt.module.comp);
      if (!mods.some((m) => mainTypeOf(m.comp) === 'mainCPU')) return out;
      for (const m of mods) {
        if (mainTypeOf(m.comp) !== 'driver' || m.comp.bool_disable) continue;
        const busPorts = interfacesOf(m.comp).filter((i) => ['CAN', 'RS485', 'RS422', 'ETH'].includes(i.type));
        if (busPorts.length && !onControllerBus.has(m.comp)) out.push({ module: nameOf(m.comp), ...say('drive.reachable', { types: [...new Set(busPorts.map((i) => i.type))].join(' / ') }) });
      }
      return out;
    },
  },
  {
    id: 'motor.linked', level: 'error', scope: 'topology', title: 'Motors are wired to a driver',
    check: ({ mods }) => {
      const out: Out = [];
      for (const m of mods) {
        if (m.comp.bool_disable) continue;
        const line = interfacesOf(m.comp).filter((i) => i.type === 'LINE');
        const enc = interfacesOf(m.comp).filter((i) => i.type === 'ENCR');
        // a motor has power and encoder ports and nothing to talk on a bus with
        if (!line.length || interfacesOf(m.comp).some((i) => ['CAN', 'RS485', 'ETH'].includes(i.type))) continue;
        const missing = [...line, ...enc].filter((i) => i.linked_interface_uuid.length === 0).map((i) => i.key);
        if (missing.length) out.push({ module: nameOf(m.comp), path: `if/${missing[0]}`, ...say('motor.linked', { ports: missing.join(', ') }) });
      }
      return out;
    },
  },
  {
    id: 'func.configured', level: 'info', scope: 'vehicle', title: 'Functions are configured',
    check: ({ p, mods }) => {
      if (!mods.length) return [];
      const byFunc = new Map<string, boolean>();
      for (const i of instances(p)) byFunc.set(i.func, (byFunc.get(i.func) ?? false) || !i.empty);
      return [...byFunc].filter(([, any]) => !any).map(([f]) => ({ path: f, ...say('func.configured', { func: f }) }));
    },
  },
  {
    id: 'sensor.pose', level: 'warning', scope: 'vehicle', title: 'Networked sensors have a mounting pose',
    check: ({ mods }) => mods
      .filter((m) => mainTypeOf(m.comp) === 'sensor' && !m.comp.bool_disable && interfacesOf(m.comp).some((i) => i.type === 'ETH' && i.linked_interface_uuid.length))
      .filter((m) => !poseOf(m.comp).hasPose || (poseOf(m.comp).x === 0 && poseOf(m.comp).y === 0 && poseOf(m.comp).z === 0))
      .map((m) => ({ module: nameOf(m.comp), path: 'struct/locCoordX', ...say('sensor.pose') })),
  },
  {
    id: 'chassis.rotateDiameter', level: 'info', scope: 'vehicle', title: 'Rotation diameter covers the footprint',
    check: ({ mods }) => {
      const out: Out = [];
      for (const m of mods.filter((x) => mainTypeOf(x.comp) === 'chassis')) {
        const n = (k: string) => numAt(m, new RegExp(`/${k}\\s*\\(Idle\\)$`)) ?? 0;
        const diag = 2 * Math.hypot(Math.max(n('headOffset'), n('tailOffset')), Math.max(n('leftOffset'), n('rightOffset')));
        const row = rows(m.comp).find((r) => r.key === 'rotateDiameter');
        if (row && diag > 0 && Number(row.value) < diag - 1) out.push({ module: nameOf(m.comp), path: row.path, ...say('chassis.rotateDiameter', { value: String(row.value), diag: fmt(diag) }) });
      }
      return out;
    },
  },
  {
    id: 'chassis.speed', level: 'warning', scope: 'vehicle', title: 'Maximum speed is reachable by the drive train',
    check: ({ p, mods }) => {
      const out: Out = [];
      const chassis = mods.find((m) => mainTypeOf(m.comp) === 'chassis');
      if (!chassis) return out;
      const vmaxRow = rows(chassis.comp).find((r) => /^maxSpeed\s*\(Idle\)$/.test(r.key));
      const wheels = mods.filter((m) => mainTypeOf(m.comp) === 'driveWheel');
      if (!vmaxRow || !wheels.length) return out;
      const radius = Math.max(...wheels.map((w) => numAt(w, /\/wheelRadius$/) ?? 0));
      // the motors the wheels name (relateMotor, a module reference); vendor files group them with the wheel or apart
      // (10001/10003, diff-2lidar), so the group is only a fallback for wheels that name none
      // only motors that drive a wheel: a steer wheel's steering motor (relateRotMotor) does not set the travel speed
      const named = new Set(driveTrains(p).flatMap((t) => drivingMotorParts(t).map((part) => part.name)));
      const groups = new Set(wheels.map((w) => w.group));
      const motors = mods.filter(isMotor).filter((m) => named.has(nameOf(m.comp)));
      for (const motor of motors.length ? motors : mods.filter((m) => isMotor(m) && groups.has(m.group))) {
        const rpm = numAt(motor, /\/RPM$/), gear = numAt(motor, /\/gearRatio$/);
        if (!rpm || !gear || !radius) continue;
        const v = (rpm / gear / 60) * 2 * Math.PI * radius;
        if (v < Number(vmaxRow.value) * 0.98) {
          out.push({ module: nameOf(chassis.comp), path: vmaxRow.path, ...say('chassis.speed', { vmax: String(vmaxRow.value), motor: nameOf(motor.comp), rpm, gear, radius, v: fmt(v) }) });
          break;
        }
      }
      return out;
    },
  },
  {
    id: 'lidar.heading', level: 'warning', scope: 'vehicle', title: 'Lidar faces away from the vehicle body',
    check: ({ p, mods }) => {
      const out: Out = [];
      for (const m of mods.filter(isLaser)) {
        const ps = absolutePose(p, m); // on the vehicle, through any rotated parent
        const r = Math.hypot(ps.x, ps.y);
        if (r < 50) continue;
        const dot = (Math.cos(deg(ps.yaw)) * ps.x + Math.sin(deg(ps.yaw)) * ps.y) / r;
        if (dot < -0.2) out.push({ module: nameOf(m.comp), path: 'struct/locCoordYAW', ...say('lidar.heading', { x: fmt(ps.x), y: fmt(ps.y), yaw: ps.yaw }) });
      }
      return out;
    },
  },
  {
    id: 'lidar.forward', level: 'warning', scope: 'vehicle', title: 'Obstacle-avoidance lasers cover the forward direction',
    check: ({ p, mods }) => {
      const bound = bindings(p).filter((b) => b.enabled && /laser/i.test(b.key) && /safety|obs|avoid/i.test(`${b.func}/${b.child}/${b.key}/${b.attrKey}`));
      const lasers = bound.map((b) => mods.find((m) => nameOf(m.comp) === b.module)).filter((m): m is ModuleRef => !!m);
      if (!lasers.length) return [];
      const covers = (m: ModuleRef) => {
        // the range actually used where recorded, else the nominal one; none recorded: unknown, do not guess
        const f = fovOf(m);
        if (!f) return true;
        const s = f.usedStart ?? f.start, e = f.usedEnd ?? f.end;
        let rel = (0 - absolutePose(p, m).yaw) % 360;
        if (rel > 180) rel -= 360;
        if (rel < -180) rel += 360;
        return s <= e ? rel >= s && rel <= e : rel >= s || rel <= e; // a range may wrap past ±180°
      };
      return lasers.some(covers) ? [] : [{ module: nameOf(lasers[0].comp), path: 'struct/locCoordYAW', ...say('lidar.forward', { lasers: lasers.map((m) => nameOf(m.comp)).join(', ') }) }];
    },
  },
  {
    id: 'motor.rating', level: 'info', scope: 'vehicle', title: 'Motor ratings are filled in',
    check: ({ mods }) => mods.filter(isMotor).filter((m) => ['torque', 'ratedCurr'].some((k) => numAt(m, new RegExp(`/${k}$`)) === 0))
      .map((m) => ({ module: nameOf(m.comp), path: 'private/motorAttr', ...say('motor.rating') })),
  },
  {
    id: 'battery.rating', level: 'info', scope: 'vehicle', title: 'Battery ratings are filled in',
    check: ({ mods }) => mods.filter((m) => mainTypeOf(m.comp) === 'battery').filter((m) => {
      const rs = rows(m.comp).filter((r) => /rated(Voltage|Capacity)/i.test(r.key));
      return rs.length > 0 && rs.every((r) => Number(r.value) === 0);
    }).map((m) => ({ module: nameOf(m.comp), path: 'private/batteryAttr', ...say('battery.rating') })),
  },
];

export interface Report { findings: Finding[]; errors: number; warnings: number; infos: number }

export function validate(p: Project, rules: Rule[] = RULES): Report {
  const ctx: Ctx = { p, mods: modules(p) };
  const findings: Finding[] = [];
  for (const r of rules) {
    let found: Out;
    try {
      found = r.check(ctx);
    } catch (err) {
      found = [say('rule.failed', { detail: messageOf(err) })];
    }
    for (const f of found) findings.push({ rule: r.id, level: r.level, scope: r.scope, ...f });
  }
  const order: Record<Level, number> = { error: 0, warning: 1, info: 2 };
  findings.sort((a, b) => order[a.level] - order[b.level]);
  return {
    findings,
    errors: findings.filter((f) => f.level === 'error').length,
    warnings: findings.filter((f) => f.level === 'warning').length,
    infos: findings.filter((f) => f.level === 'info').length,
  };
}
