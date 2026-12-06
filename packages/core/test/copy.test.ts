// The copy operation: every parameter copied unchanged, fresh UUIDs, no links or bindings, own group, same parent.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  applyOps, bindings, findModule, interfacesOf, modules, nameOf, openCmodel, poseOf, rows, saveCmodel, uuidOf, validate, withSeededUuids,
  type Op, type Project,
} from '../src/index';

const bytes = () => new Uint8Array(readFileSync('fixtures/mq-q3.cmodel'));
const open = (): Project => openCmodel(bytes(), 'mq-q3');
const copy = (p: Project, extra: Partial<Extract<Op, { op: 'copy' }>> = {}) => applyOps(p, [{ op: 'copy', module: 'laser-Front', name: 'laser-Front2', ...extra }]);
const live = (p: Project, name: string): string[] => rows(findModule(p, name)!.comp)
  .filter((r) => !/^general\/module_(name|uuid)$/.test(r.path)).map((r) => `${r.path}=${String(r.value)}`);

describe('copy operation', () => {
  it('every parameter is copied, with a new name and fresh UUIDs', () => {
    const p = open();
    copy(p);
    const a = findModule(p, 'laser-Front')!, b = findModule(p, 'laser-Front2')!;
    expect(b).toBeDefined();
    expect(live(p, 'laser-Front2')).toEqual(live(p, 'laser-Front'));
    expect(uuidOf(b.comp)).not.toBe(uuidOf(a.comp));
    const all = new Set(modules(p).filter((m) => m.comp !== b.comp).flatMap((m) => interfacesOf(m.comp).map((i) => i.interface_uuid)));
    expect(interfacesOf(b.comp).length).toBe(interfacesOf(a.comp).length);
    for (const i of interfacesOf(b.comp)) expect(all.has(i.interface_uuid)).toBe(false);
  });

  it('the copy is unlinked and the original keeps its links', () => {
    const p = open();
    const before = interfacesOf(findModule(p, 'laser-Front')!.comp).map((i) => [...i.linked_interface_uuid]);
    copy(p);
    for (const i of interfacesOf(findModule(p, 'laser-Front2')!.comp)) expect(i.linked_interface_uuid).toEqual([]);
    expect(interfacesOf(findModule(p, 'laser-Front')!.comp).map((i) => [...i.linked_interface_uuid])).toEqual(before);
  });

  it('same parent, no function bindings, own flat group', () => {
    const p = open();
    const n = bindings(p).length;
    copy(p);
    expect(poseOf(findModule(p, 'laser-Front2')!.comp).parentUuid).toBe(poseOf(findModule(p, 'laser-Front')!.comp).parentUuid);
    expect(bindings(p).length).toBe(n);
    expect(bindings(p).some((b) => b.module === 'laser-Front2')).toBe(false);
    const rules = validate(p).findings.map((f) => f.rule);
    expect(rules).not.toContain('tree.flat');
    expect(findModule(p, 'laser-Front2')!.group).not.toBe(findModule(p, 'laser-Front')!.group);
  });

  it('values are not changed: the duplicated IP is reported, not silently replaced', () => {
    const p = open();
    copy(p);
    expect(live(p, 'laser-Front2')).toContain('if/ETH_1/param/ip=192.168.1.85');
    expect(validate(p).findings.map((f) => f.rule)).toContain('net.ip');
  });

  it('a taken name fails, names the operation, and changes nothing', () => {
    const p = open();
    const before = saveCmodel(p);
    expect(() => applyOps(p, [
      { op: 'pose', module: 'laser-Front', x: 1 },
      { op: 'copy', module: 'laser-Front', name: 'laser-Back' },
    ])).toThrow(/operation 2/);
    expect(Buffer.from(saveCmodel(p)).equals(Buffer.from(before))).toBe(true);
  });

  it('an unknown module fails', () => {
    expect(() => applyOps(open(), [{ op: 'copy', module: 'nope', name: 'x' }])).toThrow(/operation 1/);
  });

  it('deterministic under seeded UUIDs', () => {
    const run = () => withSeededUuids('probe', () => { const p = open(); copy(p); return saveCmodel(p, { mtime: new Date('2020-01-01') }); });
    expect(Buffer.from(run()).equals(Buffer.from(run()))).toBe(true);
  });

  it('pose replaces only the given coordinates', () => {
    const p = open();
    const y = poseOf(findModule(p, 'laser-Front')!.comp).y;
    copy(p, { pose: { x: 123 } });
    const c = poseOf(findModule(p, 'laser-Front2')!.comp);
    expect(c.x).toBe(123);
    expect(c.y).toBe(y);
  });

  it('a module of a composite group gets its own group without the composite module_sys', () => {
    const p = open();
    const src = findModule(p, 'motor_L')!;
    expect(src.group.module_sys).not.toBe('');
    applyOps(p, [{ op: 'copy', module: 'motor_L', name: 'motor_L2' }]);
    const c = findModule(p, 'motor_L2')!;
    expect(c.group.module_componets.length).toBe(1);
    expect(c.group.module_sys).toBe('');
    expect(src.group.module_componets.map((m) => nameOf(m))).not.toContain('motor_L2');
  });

  it('survives save and reopen', () => {
    const p = open();
    copy(p);
    const again = openCmodel(saveCmodel(p), 'x');
    expect(again.loadIssues).toEqual([]);
    expect(modules(again).map((m) => nameOf(m.comp))).toContain('laser-Front2');
  });
});
