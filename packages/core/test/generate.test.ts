import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  addFunction, applyOps, BatchError, bindings, compileSpec, diffProjects, EditError, extractSpec, findModule, get, instances,
  loadCatalog, modules, nameOf, openCmodel, rebuildPlain, removeFunction, reviewList, saveCmodel, setFunctionParam, slots, SpecError,
  validate, type AmrSpec, type Catalog,
} from '../src/index';
import { FuncCommonAttrType } from '../src/proto/index';
import { readCmodel } from '../src/node';

const VEHICLES = ['diff-2lidar', 'modelset', 'modelset-wide', 'mq-q3', 'mq-q3-actuator'];
const bytes = (f: string) => new Uint8Array(readFileSync(`fixtures/${f}.cmodel`));
let cat: Catalog;
beforeAll(async () => {
  cat = await loadCatalog();
  for (const f of VEHICLES) cat.addReference(f, bytes(f));
});

describe('functions from the capability library', () => {
  it('every instance in every fixture rebuilds from the library with the same structure', () => {
    // values, units and the clone flag aside: the vendor tool omits some units and writes clone_enable inconsistently
    const strip = (o: unknown) => JSON.parse(JSON.stringify(o, (k, v) => (['unit', 'clone_enable', 'string_value', 'string_fix', 'bool_value', 'int32_value', 'uint32_value', 'float_value', 'double_value', 'int64_value', 'uint64_value'].includes(k) ? undefined : v)));
    let n = 0;
    for (const f of [...VEHICLES, 'default-template']) {
      const p = readCmodel(`fixtures/${f}.cmodel`);
      const list = instances(p);
      let i = 0;
      for (const fn of p.func.function) for (const ch of fn.child_function) for (const a of ch.attr) {
        const orig = FuncCommonAttrType.toObject(a as never, { enums: String, longs: String });
        const rebuilt = FuncCommonAttrType.toObject(FuncCommonAttrType.fromObject(rebuildPlain(p, list[i++])), { enums: String, longs: String });
        expect(strip(rebuilt), `${f} ${a.key}`).toEqual(strip(orig));
        n++;
      }
    }
    expect(n).toBe(115);
  });

  it('lists slots with variants and accepted module types', () => {
    const s = slots(openCmodel(cat.blank()));
    const sensor = s.find((x) => x.slot === 'safetyAbility/safetySensor')!;
    const laser = sensor.variants.find((v) => v.key === 'SAFETY_OBS_LASER')!;
    expect(laser.params.find((x) => x.key === 'relatedSafetyLaser')!.accepts).toEqual(['sensor/laser', 'sensor/3DLaser']);
    expect(sensor.repeatable).toBe(true);
    expect(s.some((x) => x.slot.startsWith('vcuCtlAbility/vcuCtl/'))).toBe(true); // a child with several definitions
  });

  it('adds, changes and removes instances, replacing and restoring the placeholder', () => {
    const p = openCmodel(cat.blank());
    expect(instances(p).filter((i) => i.slot === 'safetyAbility/safetySensor').map((i) => i.empty)).toEqual([true]);
    const r = applyOps(p, [{ op: 'add', template: 'mq-q3::laser-Front' }], cat);
    expect(r.added).toEqual(['laser-Front']);
    const k1 = addFunction(p, 'safetyAbility/safetySensor', 'SAFETY_OBS_LASER', { relatedSafetyLaser: 'laser-Front' });
    const k2 = addFunction(p, 'safetyAbility/safetySensor', 'SAFETY_OBS_LASER', { relatedSafetyLaser: 'laser-Front' });
    expect(k1).toBe('safetySensorUniqueKey');
    expect(k2).toMatch(/^safetySensorUniqueKey_\d{5}$/);
    expect(instances(p).filter((i) => i.slot === 'safetyAbility/safetySensor').map((i) => i.variant)).toEqual(['SAFETY_OBS_LASER', 'SAFETY_OBS_LASER']);
    expect(bindings(p).filter((b) => b.module === 'laser-Front').length).toBe(2);
    // module type is checked against the slot
    applyOps(p, [{ op: 'add', template: 'mq-q3::gyro' }], cat);
    expect(() => setFunctionParam(p, k2, 'relatedSafetyLaser', 'gyro')).toThrow(/accepts sensor\/laser or sensor\/3DLaser/);
    expect(() => addFunction(p, 'safetyAbility/safetySensor', 'NOPE')).toThrow(EditError);
    removeFunction(p, k1);
    removeFunction(p, k2);
    expect(instances(p).filter((i) => i.slot === 'safetyAbility/safetySensor').map((i) => i.empty)).toEqual([true]);
    // and it all encodes
    expect(instances(openCmodel(saveCmodel(p))).length).toBe(instances(p).length);
  });

  it('nested choices follow the library defaults and can be switched', () => {
    const p = openCmodel(cat.blank());
    applyOps(p, [{ op: 'add', template: 'modelset::EMCY-FRONT' }], cat);
    const k = addFunction(p, 'safetyAbility/safetyIO', 'SAFETY_IO_EMC_STOP', { relatedEmcBtn: 'EMCY-FRONT' });
    const before = instances(p).find((i) => i.key === k)!.params;
    expect(Object.keys(before)).toContain('emcMode');
    const other = slots(p).find((s) => s.slot === 'safetyAbility/safetyIO')!.variants.find((v) => v.key === 'SAFETY_IO_EMC_STOP')!.params.find((x) => x.key === 'emcMode')!.options!.find((o) => o.key !== before.emcMode)!.key;
    setFunctionParam(p, k, 'emcMode', other);
    expect(instances(p).find((i) => i.key === k)!.params.emcMode).toBe(other);
    expect(() => setFunctionParam(p, k, 'emcMode', 'nope')).toThrow(EditError);
  });
});

describe('batch operations', () => {
  it('are all-or-nothing and name the failing operation', () => {
    const p = readCmodel('fixtures/mq-q3.cmodel');
    const before = saveCmodel(p);
    let err: unknown;
    try {
      applyOps(p, [
        { op: 'set', module: 'laser-Front', path: 'struct/locCoordX', value: 1 },
        { op: 'link', a: 'MainController.CAN_3', b: 'laser-Front.ETH_1' },
      ], cat);
    } catch (e) { err = e; }
    expect(err).toBeInstanceOf(BatchError);
    expect((err as Error).message).toMatch(/^operation 2 \(link\)/);
    expect(get(findModule(p, 'laser-Front')!.comp, 'struct/locCoordX')).toBe(405);
    expect(saveCmodel(p)).toEqual(before);
  });
});

describe('spec compiler', () => {
  it('golden rebuild: every vehicle rebuilt from its extracted spec equals the original', () => {
    for (const f of VEHICLES) {
      const orig = readCmodel(`fixtures/${f}.cmodel`);
      const { spec, notes } = extractSpec(orig, cat, { reference: f });
      expect(notes, f).toEqual([]);
      const rebuilt = openCmodel(compileSpec(spec, cat).bytes, f);
      const d = diffProjects(orig, rebuilt);
      expect([d.added, d.removed, d.modules, d.abilities, d.files], f).toEqual([[], [], [], [], []]);
      // the actuator's lift actor: the vendor tool leaves out units the library has
      const residual = d.functions.filter((c) => !c.path.endsWith('/unit'));
      expect(residual, f).toEqual([]);
      if (f !== 'mq-q3-actuator') expect(d.functions, f).toEqual([]);
      expect(validate(rebuilt).errors).toBe(validate(orig).errors);
    }
  });

  it('is deterministic: the same spec gives the same bytes', () => {
    const { spec } = extractSpec(readCmodel('fixtures/mq-q3.cmodel'), cat, { reference: 'mq-q3' });
    expect(compileSpec(spec, cat).bytes).toEqual(compileSpec(spec, cat).bytes);
  });

  const NEW: AmrSpec = {
    amr: 'DEMO-600',
    base: 'mq-q3', clear: true,
    modules: [
      { template: 'mq-q3::chassis_diff', name: 'chassis', params: { 'private/chassisAttr/maxSpeed(Idle)': 1500 } },
      { template: 'mq-q3::MainController' },
      { template: 'mq-q3::diffWheel_left', pose: { parent: 'chassis' } },
      { template: 'mq-q3::diffWheel_right', pose: { parent: 'chassis' } },
      { template: 'mq-q3::motor_L' }, { template: 'mq-q3::motor_R' },
      { template: 'mq-q3::servo_driver_L' }, { template: 'mq-q3::servo_driver_R' },
      { template: 'mq-q3::laser-Front', pose: { x: 410, y: 0, yaw: 0 }, params: { 'if/ETH_1/param/ip': '192.168.1.85' } },
      { template: 'mq-q3::battery' },
    ],
    links: [
      ['MainController.CAN_2', 'servo_driver_L.CAN_1'], ['MainController.CAN_2', 'servo_driver_R.CAN_1'],
      ['servo_driver_L.LINE_1', 'motor_L.LINE_1'], ['servo_driver_L.ENCR_1', 'motor_L.ENCR_1'],
      ['servo_driver_R.LINE_1', 'motor_R.LINE_1'], ['servo_driver_R.ENCR_1', 'motor_R.ENCR_1'],
      ['MainController.ETH_2', 'laser-Front.ETH_1'],
    ],
    allocate: { canNodeIds: [{ bus: 'MainController.CAN_2', start: 3 }] },
    functions: [
      { slot: 'safetyAbility/safetySensor', variant: 'SAFETY_OBS_LASER', params: { relatedSafetyLaser: 'laser-Front' } },
      { slot: 'locationAbility/navi', variant: 'NAVI_SLAM', params: { relatedLaser: 'laser-Front' } },
    ],
    assumed: ['laser-Front.pose.x'],
  };

  it('builds a new vehicle from reference modules, with derived node IDs and provenance', () => {
    const r = compileSpec(NEW, cat);
    const p = openCmodel(r.bytes, 'DEMO-600');
    expect(modules(p).map((m) => nameOf(m.comp)).sort()).toEqual(['MainController', 'battery', 'chassis', 'diffWheel_left', 'diffWheel_right', 'laser-Front', 'motor_L', 'motor_R', 'servo_driver_L', 'servo_driver_R']);
    expect(r.derived.map((d) => [d.module, d.value])).toEqual([['servo_driver_L', 3], ['servo_driver_R', 4]]);
    expect(get(findModule(p, 'chassis')!.comp, 'private/chassisAttr/maxSpeed(Idle)')).toBe(1500);
    expect(r.provenance['laser-Front|struct/locCoordX']).toEqual({ source: 'assumed', value: 410 });
    expect(r.provenance['laser-Front|if/ETH_1/param/ip']).toEqual({ source: 'spec', value: '192.168.1.85' });
    expect(r.provenance['servo_driver_L|if/CAN_1/param/nodeId'].source).toBe('derived');
    expect(instances(p).filter((i) => !i.empty).map((i) => i.variant).sort()).toEqual(['NAVI_SLAM', 'SAFETY_OBS_LASER']);
    expect(validate(p).findings.filter((f) => f.level === 'error')).toEqual([]);
    const review = reviewList(r.project, r.provenance);
    expect(review.some((x) => x.module === 'laser-Front' && x.path === 'struct/locCoordX' && x.source === 'assumed')).toBe(true);
    expect(review.some((x) => x.source === 'template')).toBe(true);
  });

  it('completeness rules catch an unwired drive train', () => {
    const r = compileSpec({ ...NEW, amr: 'X', links: NEW.links!.filter(([a]) => !a.includes('LINE') && !a.includes('CAN')), allocate: undefined }, cat);
    const rules = new Set(validate(r.project).findings.filter((f) => f.level === 'error').map((f) => f.rule));
    expect(rules.has('drive.reachable')).toBe(true);
    expect(rules.has('motor.linked')).toBe(true);
  });

  it('reports errors with the spec path', () => {
    const bad = (s: Partial<AmrSpec>) => () => compileSpec({ ...NEW, ...s } as AmrSpec, cat);
    expect(bad({ modules: [...NEW.modules!, { template: 'mq-q3::nope' }] })).toThrow(/^modules\[10\]: Unknown reference module/);
    expect(bad({ links: [['MainController.CAN_9', 'motor_L.LINE_1']] })).toThrow(/^links\[0\]: MainController has no port "CAN_9"/);
    expect(bad({ modules: [{ ...NEW.modules![0], params: { 'private/chassisAttr/maxSpeed(Idle)': 'fast' } }, ...NEW.modules!.slice(1)] })).toThrow(/^modules\[0\]\.params\.private\/chassisAttr\/maxSpeed\(Idle\): .*expects a number/);
    expect(bad({ functions: [{ slot: 'safetyAbility/safetySensor', variant: 'SAFETY_OBS_LASER', params: { relatedSafetyLaser: 'battery' } }] })).toThrow(/^functions\[0\]: "battery" is battery\//);
    expect(bad({ base: 'nowhere' })).toThrow(SpecError);
    expect(() => compileSpec({} as AmrSpec, cat)).toThrow(/amr/);
  });

  it('the built-in blank base works with catalog templates', () => {
    const r = compileSpec({ amr: 'B', modules: [{ template: 'MCPU-RA-MC-R318AT' }] }, cat);
    expect(modules(r.project).length).toBe(1);
  });
});
