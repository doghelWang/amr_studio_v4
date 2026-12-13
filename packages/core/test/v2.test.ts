/**
 * Files written by the V2.0 vendor tool (robots 10001/10003, 2026-12-12) and what the firmware did with them.
 *
 * V2.0 writes fields our proto (V1.0) does not define, on the choice (Message_ComboAttr) of function instances:
 * field 12 = 1 (bytes 60 01) on choices that have an on/off switch, field 13 = 1 (68 01) when the instance is on.
 * AbiSet marks the same choices with field 12. The firmware created only switched-on instances (10001: BUTTON_START
 * and BUTTON_RESET both name button_reset; only BUTTON_RESET has field 13, and only that button was created).
 * The two robot models are not committed (the repo is public), so a V1.0 fixture is given exactly those bytes, on the
 * choices that carry them in 10001's AbiSet. Adding a V2.0 file to fixtures/ puts it under every fixture test too.
 */
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  addFunction, applyOps, bindings, compileSpec, decode, diffProjects, encode, extractSpec, findModule, instances, loadCatalog, openCmodel, restore,
  saveCmodel, setAttr, setFunctionEnabled, setFunctionParam, snapshot, touch, validate, EditError, type Project,
} from '../src/index';
import { readCmodel } from '../src/node';

const V2 = Uint8Array.of(0x60, 0x01); // field 12 = 1
const ON = Uint8Array.of(0x68, 0x01); // field 13 = 1
/** The children whose choices carry the switch in 10001's AbiSet (the actuator does not). */
const SWITCHED = ['locationAbility/navi', 'HCI/led', 'HCI/button', 'safetyAbility/safetyIO', 'safetyAbility/safetySensor', 'safetyAbility/safetyRound', 'distMeasureAbility/distSensor'];
type Combo = { $unknown?: Uint8Array[] };
type Attr = { key: string; combox_param?: Combo & { key: string } };
type Lib = { function_ability: { type: string; child_function: { type: string; attr: Attr[] }[] }[] };
const hex = (u?: Uint8Array[]) => (u ?? []).map((x) => Buffer.from(x).toString('hex')).join(' ');

/** A V1.0 fixture written as the V2.0 tool would: switch fields on the library and on every instance, `on` decides field 13. */
function asV2(name: string, on: (variant: string, key: string) => boolean): Project {
  const p = readCmodel(`fixtures/${name}.cmodel`);
  for (const f of (p.abi as unknown as Lib).function_ability) for (const ch of f.child_function) {
    if (!SWITCHED.includes(`${f.type}/${ch.type}`)) continue;
    for (const a of ch.attr) if (a.combox_param) a.combox_param.$unknown = [V2];
  }
  for (const f of p.func.function) for (const ch of f.child_function) {
    if (!SWITCHED.includes(`${f.type}/${ch.type}`)) continue;
    for (const a of ch.attr as Attr[]) if (a.combox_param) a.combox_param.$unknown = on(a.combox_param.key, a.key) ? [V2, ON] : [V2];
  }
  touch(p, 'func');
  touch(p, 'abi');
  return openCmodel(saveCmodel(p), `${name}-v2`); // through the bytes: the decoder must keep the fields
}

describe('codec: fields the proto does not define are kept', () => {
  it('decode → encode keeps them byte for byte, in all three files', () => {
    const p = asV2('mq-q3', () => true);
    for (const kind of ['func', 'abi'] as const) {
      const bytes = encode(kind, p[kind]);
      expect(Buffer.compare(Buffer.from(encode(kind, decode(kind, bytes))), Buffer.from(bytes)), kind).toBe(0);
    }
    // a component message too (any nesting level)
    const comp = p.comp as unknown as Combo;
    comp.$unknown = [Uint8Array.of(0xf8, 0x06, 0x05)]; // field 111 = 5
    const back = decode('comp', encode('comp', p.comp)) as unknown as Combo;
    expect(hex(back.$unknown)).toBe('f80605');
  });

  it('they survive an edit of the same file, undo, and save → open', () => {
    const p = asV2('mq-q3', () => true);
    const before = encode('func', p.func);
    const s = snapshot(p);
    const inst = instances(p).find((i) => i.variant === 'SAFETY_IO_EMC_STOP')!;
    setFunctionParam(p, inst.id, 'emcMode', 'stopAndFreerun');
    const after = openCmodel(saveCmodel(p), 'x');
    const edited = instances(after).find((i) => i.id === inst.id)!;
    expect(edited.params.emcMode).toBe('stopAndFreerun');
    expect(edited.enabled).toBe(true);
    // every instance still carries its fields
    for (const f of after.func.function) for (const ch of f.child_function) for (const a of ch.attr as Attr[]) {
      if (SWITCHED.includes(`${f.type}/${ch.type}`)) expect(hex(a.combox_param?.$unknown), a.key).toBe('6001 6801');
    }
    restore(p, s);
    expect(Buffer.compare(Buffer.from(encode('func', p.func)), Buffer.from(before))).toBe(0);
  });

  it('only fields that are not understood are reported', () => {
    const p = asV2('mq-q3', () => true);
    expect(validate(p).findings.filter((f) => f.rule === 'file.unknownFields')).toEqual([]);
    const comp = p.comp.more_module_info[0].module_componets[0] as unknown as Combo;
    comp.$unknown = [Uint8Array.of(0xf8, 0x06, 0x05)];
    const found = validate(p).findings.filter((f) => f.rule === 'file.unknownFields');
    expect(found.map((f) => f.message)).toEqual([expect.stringMatching(/CompDesc.*Message_Module_Componets #111 ×1/)]);
  });
});

describe('V2.0 function switch', () => {
  it('reads on, off, and no switch (V1.0 files and choices without one)', () => {
    expect(instances(readCmodel('fixtures/mq-q3.cmodel')).every((i) => i.enabled === undefined)).toBe(true);
    const p = asV2('mq-q3', (v) => v !== 'BUTTON_START');
    const list = instances(p);
    expect(list.find((i) => i.variant === 'BUTTON_START')!.enabled).toBe(false);
    expect(list.find((i) => i.variant === 'BUTTON_RESET')!.enabled).toBe(true);
  });

  it('a switched-off emergency stop does not count as one', () => {
    const p = asV2('mq-q3', (v) => v !== 'SAFETY_IO_EMC_STOP');
    expect(bindings(p).filter((b) => /Emc/.test(b.key)).every((b) => !b.enabled)).toBe(true);
    const rules = validate(p).findings.map((f) => f.rule);
    expect(rules).toContain('vehicle.estop');
    expect(rules).toContain('func.switchedOff');
    expect(validate(asV2('mq-q3', () => true)).findings.map((f) => f.rule)).not.toContain('vehicle.estop');
  });

  it('switches an instance on and off; instances without a switch refuse', () => {
    const p = asV2('mq-q3', () => false);
    const start = instances(p).find((i) => i.variant === 'BUTTON_START')!;
    setFunctionEnabled(p, start.id, true);
    expect(instances(openCmodel(saveCmodel(p), 'x')).find((i) => i.id === start.id)!.enabled).toBe(true);
    applyOps(p, [{ op: 'switchFunction', id: start.id, enabled: false }]);
    expect(instances(p).find((i) => i.id === start.id)!.enabled).toBe(false);
    expect(() => setFunctionEnabled(readCmodel('fixtures/mq-q3.cmodel'), start.id, true)).toThrow(EditError);
  });

  it('generating: a new instance gets the switch as the vendor writes it, on unless asked otherwise', () => {
    const p = asV2('mq-q3', () => true);
    const raw = (key: string) => {
      for (const f of p.func.function) for (const ch of f.child_function) for (const a of ch.attr as Attr[]) if (a.key === key) return hex(a.combox_param?.$unknown);
      return 'missing';
    };
    const on = addFunction(p, 'HCI/button', 'BUTTON_PICK', { relatedBtn: 'NONE' });
    const off = addFunction(p, 'HCI/button', 'BUTTON_DROP', {}, { enabled: false });
    expect(raw(on)).toBe('6001 6801');
    expect(raw(off)).toBe('6001');
    // the actuator's choice has no switch in the library: nothing is added
    const act = instances(p).find((i) => i.func === 'actorAbility');
    if (act) expect(raw(act.key)).toBe('');
  });

  it('without clone_enable, a switched choice holds one instance per variant (as the V2.0 tool writes navigation)', () => {
    const p = asV2('mq-q3', () => true);
    const lib = (p.abi as unknown as Lib).function_ability.find((f) => f.type === 'locationAbility')!.child_function[0].attr[0] as Attr & { clone_enable?: boolean };
    lib.clone_enable = false;
    const navi = instances(p).filter((i) => i.child === 'navi').map((i) => i.variant);
    const other = ['NAVI_SLAM', 'NAVI_INERTANCE', 'NAVI_CODE', 'NAVI_VSLAM'].find((v) => !navi.includes(v));
    if (other) expect(() => addFunction(p, 'locationAbility/navi', other, {}, { key: 'naviUniqueKey' })).not.toThrow();
    expect(() => addFunction(p, 'locationAbility/navi', navi[0], {}, { key: 'naviUniqueKey' })).toThrow(/only one/);
  });

  it('diff reports a switch that changed (the plain form cannot see it)', () => {
    const a = asV2('mq-q3', (v) => v !== 'BUTTON_START');
    const b = asV2('mq-q3', (v) => v !== 'BUTTON_START');
    expect(diffProjects(a, b).total).toBe(0);
    setFunctionEnabled(b, instances(b).find((i) => i.variant === 'BUTTON_START')!.id, true);
    const d = diffProjects(a, openCmodel(saveCmodel(b), 'b'));
    expect(d.functions).toEqual([{ path: expect.stringMatching(/^HCI\/button\/.*: enabled$/), a: false, b: true }]);
  });

  it('a spec keeps the switch: extract → compile gives the same states', async () => {
    const cat = await loadCatalog();
    const p = asV2('mq-q3', (v) => !/START|SPOT|COLLISION/.test(v));
    const bytes = saveCmodel(p);
    cat.addReference('mq-q3-v2', bytes);
    const { spec } = extractSpec(p, cat, { reference: 'mq-q3-v2' });
    expect(spec.functions!.filter((f) => f.enabled === false).length).toBeGreaterThan(0);
    const rebuilt = openCmodel(compileSpec(spec, cat).bytes, 'r');
    const states = (q: Project) => instances(q).map((i) => `${i.id}:${i.variant}:${i.enabled}`);
    expect(states(rebuilt)).toEqual(states(p));
  });
});

describe('CANopen node IDs (firmware log of 10001/10003)', () => {
  it("the controller's own ID clashing with a device is a note; two devices clashing is an error", () => {
    const p = readCmodel('fixtures/modelset.cmodel');
    setAttr(p, findModule(p, 'MainController')!, 'if/CAN_2/param/nodeId', 3); // = driver_left
    let r = validate(p);
    expect(r.findings.filter((f) => f.rule === 'can.nodeId')).toEqual([]);
    expect(r.findings.find((f) => f.rule === 'can.controllerNodeId')!.message).toMatch(/MainController.CAN_2 has node ID 3, the same as driver_left.CAN_1/);
    setAttr(p, findModule(p, 'driver_right')!, 'if/CAN_1/param/nodeId', 3);
    r = validate(p);
    expect(r.findings.find((f) => f.rule === 'can.nodeId')!.message).toMatch(/driver_left.CAN_1, driver_right.CAN_1/);
  });
});

// The robots' own files, when present (they are not in the repo): everything above, on the real bytes.
const REAL = ['10001', '10003'].map((n) => `${process.env.AMR_V2_DIR ?? 'fixtures'}/${n}ModelSet.cmodel`).filter(existsSync);
describe.skipIf(!REAL.length)('real V2.0 files', () => {
  it.each(REAL)('%s: round trip, switch states and firmware facts', (f) => {
    const bytes = new Uint8Array(readFileSync(f));
    const p = openCmodel(bytes, f);
    for (const kind of ['comp', 'func', 'abi'] as const) {
      const file = p.files[kind]!;
      expect(Buffer.compare(Buffer.from(encode(kind, p[kind])), Buffer.from(p.entries.get(file)!)), file).toBe(0);
    }
    const list = instances(p);
    expect(list.find((i) => i.variant === 'BUTTON_START')!.enabled).toBe(false);
    expect(list.find((i) => i.variant === 'BUTTON_RESET')!.enabled).toBe(true);
    expect(list.find((i) => i.func === 'actorAbility')!.enabled).toBeUndefined();
    expect(validate(p).findings.filter((x) => x.rule === 'can.nodeId')).toEqual([]);
  });
});
