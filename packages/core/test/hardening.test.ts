/**
 * Regression tests for the review of 2026-12-13 (an outside audit of v5.5.0, checked claim by claim against the code
 * and the real files). Each test names the defect it pins.
 */
import { readFileSync } from 'node:fs';
import { zipSync, strToU8 } from 'fflate';
import { describe, expect, it } from 'vitest';
import {
  addFunction, assumedKey, compileSpec, CmodelError, DataType, encode, findModule, FuncAttrType, instances, link, loadCatalog, modules,
  nameOf, openCmodel, readContainer, renameModule, saveCmodel, setAttr, setDisabled, setElementValue, UNZIP_LIMITS, validate,
  EditError, type BaseElement, type FuncAttribute,
} from '../src/index';
import { readCmodel } from '../src/node';

describe('setElementValue', () => {
  it('fills an empty FuncDesc attribute by FuncDesc\'s own type numbers (FIXED_E = 11, DATA_COMBOX_E = 12)', () => {
    const ref = { key: 'relatedLaser', type: FuncAttrType.FIXED_E } as unknown as FuncAttribute;
    setElementValue(ref, 'laser-Front', 'func');
    expect(ref.string_fix).toBe('laser-Front');
    expect(ref.combo_type).toBeUndefined();
    const choice = { key: 'mode', type: FuncAttrType.DATA_COMBOX_E } as unknown as FuncAttribute;
    setElementValue(choice, 'A', 'func');
    expect((choice.combo_type as { type_key: string }).type_key).toBe('A');
    // CompDesc numbers them the other way round
    const comp = { key: 'relateMotor', type: DataType.FIXED_E } as unknown as BaseElement;
    setElementValue(comp, 'motor_L');
    expect(comp.string_fix).toBe('motor_L');
  });

  it('refuses integers that protobuf would wrap around; keeps 64-bit values past 2^53 as their digits', () => {
    const i32 = { key: 'n', type: DataType.INT32, int32_value: 0 } as unknown as BaseElement;
    expect(() => setElementValue(i32, 2 ** 31)).toThrow(EditError);
    setElementValue(i32, -(2 ** 31));
    expect(i32.int32_value).toBe(-(2 ** 31));
    const u32 = { key: 'u', type: DataType.UINT32, uint32_value: 0 } as unknown as BaseElement;
    expect(() => setElementValue(u32, 2 ** 32)).toThrow(/outside/);
    const u64 = { key: 'big', type: DataType.UINT64, uint64_value: 0 } as unknown as BaseElement;
    setElementValue(u64, '18446744073709551615');
    expect(u64.uint64_value).toBe('18446744073709551615');
  });
});

describe('container limits', () => {
  const desc = (entries: unknown) => strToU8(JSON.stringify({ ModelFileDesc: entries }));
  it('refuses an archive that unpacks to too many files or too many bytes (zip bomb)', () => {
    const many: Record<string, Uint8Array> = { 'ModelFileDesc.json': desc([]) };
    for (let i = 0; i <= UNZIP_LIMITS.files; i++) many[`f${i}`] = new Uint8Array(1);
    expect(() => readContainer(zipSync(many))).toThrow(expect.objectContaining({ code: 'file.tooBig' }));
    const bomb = zipSync({ 'ModelFileDesc.json': desc([]), 'zeros': new Uint8Array(UNZIP_LIMITS.fileBytes + 1) }, { level: 9 });
    expect(bomb.length).toBeLessThan(1024 * 1024); // small upload, huge content
    expect(() => readContainer(bomb)).toThrow(expect.objectContaining({ code: 'file.tooBig' }));
  });

  it('a malformed ModelFileDesc entry is a CmodelError, not a TypeError', () => {
    for (const entries of [[null], [{ md5: 'x' }], [{ name: 3 }]]) {
      expect(() => readContainer(zipSync({ 'ModelFileDesc.json': desc(entries) }))).toThrow(CmodelError);
    }
  });

  it('keys of ModelFileDesc.json besides ModelFileDesc survive a save', () => {
    const p = readCmodel('fixtures/mq-q3.cmodel');
    p.descDoc = { ...p.descDoc, Tool: 'vendor 3.0' };
    setAttr(p, findModule(p, 'laser-Front')!, 'struct/locCoordX', 411);
    const doc = JSON.parse(new TextDecoder().decode(readContainer(saveCmodel(p)).zip['ModelFileDesc.json']));
    expect(doc.Tool).toBe('vendor 3.0');
    expect(Object.keys(doc)[0]).toBe('ModelFileDesc'); // the vendor's own key keeps its place
  });
});

describe('edits', () => {
  it('renaming a module follows it into function instances stored under its name (actors)', () => {
    const p = readCmodel('fixtures/mq-q3-actuator.cmodel');
    renameModule(p, findModule(p, 'lifter')!, 'lifter-A');
    const lift = instances(openCmodel(saveCmodel(p), 'x')).find((i) => i.variant === 'lift')!;
    expect(lift.label).toBe('lifter-A');
  });

  it('a failed addFunction leaves FuncDesc exactly as it was (placeholders included)', () => {
    const p = readCmodel('fixtures/modelset.cmodel');
    const before = Buffer.from(encode('func', p.func));
    expect(() => addFunction(p, 'safetyAbility/safetyIO', 'SAFETY_IO_EMC_STOP', { relatedEmcBtn: 'no-such-module' })).toThrow(EditError);
    expect(Buffer.compare(Buffer.from(encode('func', p.func)), before)).toBe(0);
  });

  it('only the main controller may link its own ETH ports (its on-board switch)', () => {
    const p = readCmodel('fixtures/mq-q3.cmodel');
    // no real non-controller module has two ETH ports, so give the laser a second one
    const groups = findModule(p, 'laser-Front')!.comp.interface_params!.interface_Group;
    const first = groups.find((i) => i.type === 'ETH')!;
    const second = Object.assign(Object.create(Object.getPrototypeOf(first)), first, { key: 'ETH_2', interface_uuid: 'f'.repeat(32), linked_interface_uuid: [] });
    groups.push(second);
    expect(() => link(p, first.interface_uuid, second.interface_uuid)).toThrow(EditError);
    const ctl = findModule(p, 'MainController')!;
    const ports = ctl.comp.interface_params!.interface_Group.filter((i) => i.type === 'ETH');
    expect(() => link(p, ports[0].interface_uuid, ports[1].interface_uuid)).not.toThrow();
  });
});

describe('check rules', () => {
  it('chassis.speed follows the wheels\' motor references when motors sit in another group (10001/10003, diff-2lidar)', () => {
    const f = validate(readCmodel('fixtures/diff-2lidar.cmodel')).findings.filter((x) => x.rule === 'chassis.speed');
    expect(f.map((x) => x.vars.motor)).toEqual(['motor-left']);
  });

  it('a disabled controller or battery does not count', () => {
    const p = readCmodel('fixtures/mq-q3.cmodel');
    for (const m of modules(p).filter((x) => /battery/.test(nameOf(x.comp)))) setDisabled(p, m, true);
    expect(validate(p).findings.map((x) => x.rule)).toContain('vehicle.battery');
  });

  it('link.self: a self-linked ETH port is reported, except on the main controller (vendor convention)', () => {
    const p = readCmodel('fixtures/diff-2lidar.cmodel');
    expect(validate(p).findings.filter((x) => x.rule === 'link.self')).toEqual([]); // the controller's own ones
    const laser = findModule(p, 'laser-front')!;
    const eth = laser.comp.interface_params!.interface_Group.find((i) => i.type === 'ETH')!;
    eth.linked_interface_uuid.push(eth.interface_uuid);
    expect(validate(p).findings.filter((x) => x.rule === 'link.self').map((x) => x.module)).toEqual(['laser-front']);
  });

  it('lidar.forward uses the pose on the vehicle (through a rotated parent)', () => {
    const p = readCmodel('fixtures/diff-2lidar.cmodel');
    const has = () => validate(p).findings.some((x) => x.rule === 'lidar.forward');
    expect(has()).toBe(true); // laser-C200 at yaw -135 with ±120°
    const laser = findModule(p, 'laser-C200')!;
    setAttr(p, laser, 'struct/locCoordYAW', 0);
    expect(has()).toBe(false);
    // the same local yaw under a parent turned round no longer looks forward
    const parent = findModule(p, 'laser-front')!;
    setAttr(p, parent, 'struct/locCoordYAW', 180);
    setAttr(p, laser, 'struct/parentNodeUuid', parent.comp.general_attr!.module_uuid!.string_value!);
    expect(has()).toBe(true);
  });
});

describe('spec', () => {
  it('assumed items in any of the three forms map to their provenance key', () => {
    expect(assumedKey('laser-Front.pose.x')).toBe('laser-Front|struct/locCoordX');
    expect(assumedKey('a.b.pose.yaw')).toBe('a.b|struct/locCoordYAW');
    expect(assumedKey('laser.v2.if/ETH_1/param/ip')).toBe('laser.v2|if/ETH_1/param/ip');
    expect(assumedKey('laser|if/ETH_1/param/ip')).toBe('laser|if/ETH_1/param/ip');
  });

  it('allocate.ips skips addresses given explicitly and stops at .254', async () => {
    const cat = await loadCatalog();
    cat.addReference('mq-q3', new Uint8Array(readFileSync('fixtures/mq-q3.cmodel')));
    const base = {
      amr: 'IPS', base: 'mq-q3', clear: true,
      modules: [
        { template: 'mq-q3::MainController' },
        { template: 'mq-q3::laser-Front', params: { 'if/ETH_1/param/ip': '192.168.1.20' } },
        { template: 'mq-q3::laser-Back' },
      ],
      links: [['MainController.ETH_2', 'laser-Front.ETH_1'], ['MainController.ETH_2', 'laser-Back.ETH_1']] as [string, string][],
    };
    const r = compileSpec({ ...base, allocate: { ips: [{ bus: 'MainController.ETH_2', prefix: '192.168.1', start: 20 }] } }, cat);
    expect(r.derived.map((d) => [d.module, d.value])).toEqual([['laser-Back', '192.168.1.21']]);
    expect(() => compileSpec({ ...base, allocate: { ips: [{ bus: 'MainController.ETH_2', prefix: '192.168.1', start: 255 }] } }, cat)).toThrow(/No free address/);
  });
});
