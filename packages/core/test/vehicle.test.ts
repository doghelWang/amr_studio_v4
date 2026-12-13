// Vehicle-level views (identity, drive trains, layout geometry) and the edits the vehicle screens use.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  absolutePose, applyOps, compileSpec, driveTrains, findModule, layoutItems, loadCatalog, modules, nameOf, newModelSpec,
  openCmodel, poseOf, portRows, saveCmodel, setAttr, setShape, shapeOf, slots, uuidOf, validate, vehicleSummary, type Project,
} from '../src/index';

const open = (f: string): Project => openCmodel(new Uint8Array(readFileSync(`fixtures/${f}.cmodel`)), f);

describe('vehicle summary', () => {
  it('identity and size come from the chassis module', () => {
    const v = vehicleSummary(open('mq-q3'));
    expect(nameOf(v.chassis!.comp)).toBe('chassis_diff');
    expect(v.driveType).toBe('diffChassis');
    expect(v.vendor).toBe('HIKROBOT');
    expect(v.size).toEqual({ l: 950, w: 650, h: 250 });
    expect(v.modules).toBe(31);
    expect(v.wheels).toBe(2);
    expect(v.byType.reduce((n, t) => n + t.count, 0)).toBe(31);
  });
  it('a model without a chassis still summarises', () => {
    const p = open('mq-q3');
    applyOps(p, [{ op: 'remove', module: 'chassis_diff' }]);
    expect(vehicleSummary(p).chassis).toBeUndefined();
    expect(vehicleSummary(p).size).toBeUndefined();
  });
});

describe('drive trains', () => {
  it('follow each wheel to the modules it names and what those are wired to', () => {
    const trains = driveTrains(open('mq-q3'));
    expect(trains.map((t) => nameOf(t.wheel.comp)).sort()).toEqual(['diffWheel_left', 'diffWheel_right']);
    const left = trains.find((t) => nameOf(t.wheel.comp) === 'diffWheel_left')!;
    const motor = left.parts.find((x) => x.role === 'relateMotor')!;
    expect(nameOf(motor.module!.comp)).toBe('motor_L');
    expect(motor.wired.map((w) => nameOf(w.module.comp))).toContain('servo_driver_L');
    expect(left.params.length).toBeGreaterThan(0);
  });
  it('a reference to a missing module is kept, with no module', () => {
    const p = open('mq-q3');
    applyOps(p, [{ op: 'remove', module: 'motor_L' }]);
    const part = driveTrains(p).find((t) => nameOf(t.wheel.comp) === 'diffWheel_left')!.parts.find((x) => x.role === 'relateMotor')!;
    expect(part.module).toBeUndefined();
    expect(part.name).toBe('motor_L');
  });
});

describe('layout', () => {
  it('lidar field of view and range come from the selected usage mode', () => {
    const laser = layoutItems(open('mq-q3')).find((i) => i.name === 'laser-Back')!;
    expect(laser.fov).toMatchObject({ start: -135, end: 135, usedStart: -90, usedEnd: 90, range90: 25000, range10: 10000 });
    expect(laser.pose).toMatchObject({ x: -395, y: -95, z: 196 });
    expect(laser.shape?.kind).toBe('cylinder');
  });
  it('a model that states only the range actually used still has a field of view; an unstated distance stays unstated', () => {
    const laser = layoutItems(open('diff-2lidar')).find((i) => i.name === 'laser-front')!;
    expect(laser.fov).toEqual({ start: -180, end: 180, range90: undefined, range10: undefined });
  });
  it('modules without scan parameters have no field of view', () => {
    expect(layoutItems(open('mq-q3')).find((i) => i.name === 'battery')!.fov).toBeUndefined();
  });
  it('poses compose with the parent (yaw rotates the child offset)', () => {
    const p = open('mq-q3');
    const front = findModule(p, 'laser-Front')!;
    const back = findModule(p, 'laser-Back')!;
    setAttr(p, back, 'struct/parentNodeUuid', uuidOf(front.comp));
    setAttr(p, front, 'struct/locCoordYAW', 90);
    const f = absolutePose(p, front);
    const a = absolutePose(p, back); // offset (-395, -95) turned by 90°
    expect(a.x).toBeCloseTo(f.x + 95);
    expect(a.y).toBeCloseTo(f.y - 395);
    expect(a.yaw).toBeCloseTo(f.yaw + poseOf(back.comp).yaw); // the rear laser itself faces backwards (180°)
  });
  it('a parent cycle does not loop', () => {
    const p = open('mq-q3');
    const front = findModule(p, 'laser-Front')!;
    const back = findModule(p, 'laser-Back')!;
    setAttr(p, back, 'struct/parentNodeUuid', uuidOf(front.comp));
    setAttr(p, front, 'struct/parentNodeUuid', uuidOf(back.comp));
    expect(Number.isFinite(absolutePose(p, back).x)).toBe(true);
  });
  it('asymmetric chassis head/tail offsets shift the chassis box relative to the motion centre', () => {
    const p = open('mq-q3');
    const ch = findModule(p, 'chassis_diff')!;
    setAttr(p, ch, 'private/motionCenterAttr/headOffset(Idle)', 151);
    setAttr(p, ch, 'private/motionCenterAttr/tailOffset(Idle)', 760);
    const items = layoutItems(p);
    const body = items.find((i) => i.type === 'chassis')!;
    expect(body.boxOffset).toEqual({ x: (151 - 760) / 2, y: 0, z: body.shape!.h / 2 });
    const wheel = items.find((i) => i.type === 'driveWheel')!;
    expect(wheel.wheelRadius).toBe(90);
  });
});

describe('interface matrix rows', () => {
  it('every port with its links and parameters', () => {
    const r = portRows(open('mq-q3'));
    const eth = r.find((x) => nameOf(x.module.comp) === 'laser-Front' && x.key === 'ETH_1')!;
    expect(eth.linked.length).toBe(1);
    expect(eth.params.map((x) => x.key)).toContain('ip');
    expect(r.every((x) => x.type)).toBe(true);
  });
});

describe('shape edits', () => {
  it('a box takes length, width and height; the change survives a save', () => {
    const p = open('mq-q3');
    applyOps(p, [{ op: 'shape', module: 'chassis_diff', l: 1000, h: 300 }]);
    const again = openCmodel(saveCmodel(p), 'x');
    expect(shapeOf(findModule(again, 'chassis_diff')!.comp)).toMatchObject({ l: 1000, w: 650, h: 300 });
  });
  it('a cylinder has one diameter; bad sizes are refused', () => {
    const p = open('mq-q3');
    const motor = findModule(p, 'motor_L')!;
    expect(() => setShape(p, motor, { l: 60, w: 70 })).toThrow(/one diameter/);
    setShape(p, motor, { l: 60 });
    expect(shapeOf(motor.comp)).toMatchObject({ l: 60, w: 60 });
    expect(() => setShape(p, motor, { h: -1 })).toThrow(/0 or more/);
  });
});

describe('a new model from scratch', () => {
  it('chassis, wheel set, controller and navigation from the catalog, with identity on the chassis', async () => {
    const catalog = await loadCatalog();
    const navi = slots(openCmodel(catalog.blank(), 'b')).find((s) => s.slot.startsWith('locationAbility/navi'))!;
    const spec = newModelSpec({
      name: 'NEW-1', chassis: 'steerChassis-Common', wheels: ['DIFF_STEER_WHEELS_DOUBL(双差速舵轮)'], controller: 'MCPU-RA-MC-R318AT',
      navigation: { slot: navi.slot, variant: 'NAVI_SLAM' }, vendor: 'ACME', materialCode: 'M-1', version: 'V1.0',
    });
    const r = compileSpec(spec, catalog);
    const v = vehicleSummary(r.project);
    expect(v.driveType).toBe('steerChassis');
    expect([v.vendor, v.materialCode, v.version]).toEqual(['ACME', 'M-1', 'V1.0']);
    expect(v.wheels).toBe(2);
    expect(modules(r.project).length).toBe(14);
    expect(r.functions.length).toBe(1);
    // what is left to do is reported, not filled in: the drives still need wiring to the controller
    expect(validate(r.project).findings.map((f) => f.rule)).toContain('drive.reachable');
  });
});
