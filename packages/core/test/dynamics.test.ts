/** Unit tests for the independent chassis dynamics estimator (packages/core/src/model/dynamics.ts). */
import { describe, expect, it } from 'vitest';
import { readCmodel } from '../src/node';
import {
  applyOps, buildPerformanceOps, drivingMotorParts, estimateChassisPerformance, extractDynamicsInputs,
  findModule, getNum, nameOf, openCmodel, saveCmodel, setAttr, validate, type DriveTrain,
} from '../src/index';

describe('chassis dynamics estimator', () => {
  it('extracts native selfWeight, totalLoadWeight and maxClimbingAngle from mq-q3', () => {
    const p = readCmodel('fixtures/mq-q3.cmodel');
    const inp = extractDynamicsInputs(p);
    expect(inp.chassisName).toBeDefined();
    expect(inp.selfWeightKg).toBe(132);
    expect(inp.loadWeightKg).toBe(600);
    expect(inp.climbingAngleDeg).toBe(5);
    expect(inp.wheelSpaceMm).toBe(603);
    expect(inp.wheels.length).toBe(2);
    expect(inp.wheels[0].wheelRadiusMm).toBe(90);
    expect(inp.wheels[0].motorRpm).toBe(2000);
    expect(inp.wheels[0].gearRatio).toBe(10);
    // mq-q3 does not record motor torque: must be reported as missing, never guessed
    expect(inp.missing).toContain('motorTorque');
  });

  it('computes speeds even when motor torque is missing, and unlocks accelerations once torque is provided', () => {
    const p = readCmodel('fixtures/mq-q3.cmodel');
    const noTorque = estimateChassisPerformance(p);
    expect(noTorque.missing).toContain('motorTorque');
    expect(noTorque.items.some((x) => x.id === 'maxSpeed.idle')).toBe(true);
    expect(noTorque.items.some((x) => x.id === 'maxAcceleration.idle')).toBe(false);

    const withTorque = estimateChassisPerformance(p, { motorTorqueNm: 2.5 });
    expect(withTorque.missing).not.toContain('motorTorque');
    const accIdle = withTorque.items.find((x) => x.id === 'maxAcceleration.idle')!;
    const accFull = withTorque.items.find((x) => x.id === 'maxAcceleration.full')!;
    const decFull = withTorque.items.find((x) => x.id === 'maxDeceleration.full')!;
    const avoidFull = withTorque.items.find((x) => x.id === 'avoidMaxDec.full')!;
    expect(accIdle.recommended).toBeGreaterThan(accFull.recommended);
    expect(avoidFull.recommended).toBeGreaterThanOrEqual(decFull.recommended);
    expect(withTorque.items.some((x) => x.id === 'rotateDiameter')).toBe(true);

    // Rotational deceleration: considers inertia + outer-edge cargo slip, and avoidRotMaxAngDec >= rotateMaxAngDeceleration
    const rotDecIdle = withTorque.items.find((x) => x.id === 'rotateMaxAngDeceleration.idle')!;
    const rotDecFull = withTorque.items.find((x) => x.id === 'rotateMaxAngDeceleration.full')!;
    const rotAvoidFull = withTorque.items.find((x) => x.id === 'avoidRotMaxAngDec.full')!;
    expect(rotDecIdle.recommended).toBeGreaterThan(rotDecFull.recommended);
    expect(rotAvoidFull.recommended).toBeGreaterThanOrEqual(rotDecFull.recommended);
    expect(withTorque.summary.inertiaFullKgM2).toBeGreaterThan(withTorque.summary.inertiaIdleKgM2!);

    // High-torque loaded vehicle is capped at outer footprint radius by cargo slip (μ_cargo * g / R_outer)
    const highTorque = estimateChassisPerformance(p, { motorTorqueNm: 10 }, { cargoFriction: 0.2 });
    const rotDecCapped = highTorque.items.find((x) => x.id === 'rotateMaxAngDeceleration.full')!;
    expect(rotDecCapped.limiter).toBe('cargoGrip');
    expect(rotDecCapped.recommended).toBeLessThan(210);
  });

  it('proposes no value for a rotation field whose unit label disagrees with its siblings (diff-2lidar)', () => {
    // diff-2lidar: avoidRotMaxAngDec "rad/s2" = 500 beside seven °/s fields; 500 rad/s² would be ~28 600 °/s².
    // Which unit the firmware reads cannot be told from the file, and a value in the wrong one is off by 57×.
    const eRad = estimateChassisPerformance(readCmodel('fixtures/diff-2lidar.cmodel'), { selfWeightKg: 200, loadWeightKg: 500, motorTorqueNm: 3 });
    expect(eRad.items.find((x) => x.id.startsWith('avoidRotMaxAngDec'))).toBeUndefined();
    expect(eRad.missing).toContain('angularUnit');
    expect(eRad.items.find((x) => x.id === 'rotateMaxAngDeceleration.idle')!.unit).toBe('°/s2'); // the consistent ones still are

    const eDeg = estimateChassisPerformance(readCmodel('fixtures/mq-q3.cmodel'), { motorTorqueNm: 3 });
    const degItem = eDeg.items.find((x) => x.id === 'avoidRotMaxAngDec.idle')!;
    expect(degItem.unit).toBe('°/s2');
    expect(degItem.recommended).toBeGreaterThan(30);
    expect(eDeg.missing).not.toContain('angularUnit');
  });

  it('a steer wheel is driven by its walking motor, not its steering motor (listed first)', () => {
    const part = (role: string, name: string) => ({ role, name, path: `private/x/${role}`, module: { comp: {} } as never, wired: [] });
    const train = { wheel: {} as never, params: [], parts: [part('relatedEncode', 'enc'), part('relateRotMotor', 'steer-M'), part('relateWalkMotor', 'walk-M')] } as DriveTrain;
    expect(drivingMotorParts(train).map((x) => x.name)).toEqual(['walk-M']);
    const diff = { wheel: {} as never, params: [], parts: [part('relateMotor', 'motor_L')] } as DriveTrain;
    expect(drivingMotorParts(diff).map((x) => x.name)).toEqual(['motor_L']);
  });

  it('without a footprint there is no inertia: rotation limits are missing, not computed from invented dimensions', () => {
    const p = readCmodel('fixtures/mq-q3.cmodel');
    const ch = findModule(p, extractDynamicsInputs(p).chassisName!)!;
    for (const k of ['headOffset(Idle)', 'tailOffset(Idle)', 'leftOffset(Idle)', 'rightOffset(Idle)']) setAttr(p, ch, `private/motionCenterAttr/${k}`, 0);
    ch.comp.general_attr!.module_shape = undefined as never;
    const e = estimateChassisPerformance(p, { motorTorqueNm: 3 });
    expect(e.missing).toContain('footprint');
    expect(e.items.filter((x) => /^rotateMaxAngAcc|^rotateMaxAngDec|^avoidRotMaxAngDec|^rotateDiameter/.test(x.id))).toEqual([]);
    expect(e.items.some((x) => x.id === 'maxSpeed.idle')).toBe(true); // what does not need it is still estimated
    expect(e.summary.inertiaIdleKgM2).toBeUndefined();
  });

  it('builds valid Ops that apply cleanly through applyOps and survive save/reopen', () => {
    const p = readCmodel('fixtures/mq-q3.cmodel');
    const est = estimateChassisPerformance(p, { selfWeightKg: 150, loadWeightKg: 500, motorTorqueNm: 2.5 });
    const ops = buildPerformanceOps(p, est);
    expect(ops.length).toBeGreaterThan(8);

    const res = applyOps(p, ops);
    expect(res.applied).toBe(ops.length);

    const reopened = openCmodel(saveCmodel(p), p.name);
    const ch = findModule(reopened, est.chassisName!)!;
    expect(getNum(ch.comp, 'private/chassisAttr/selfWeight')).toBe(150);
    expect(getNum(ch.comp, 'private/chassisAttr/totalLoadWeight')).toBe(500);
    const vIdle = est.items.find((x) => x.id === 'maxSpeed.idle')!;
    expect(getNum(ch.comp, vIdle.path)).toBe(vIdle.recommended);

    // Must not introduce any new validation errors
    const report = validate(reopened);
    expect(report.findings.filter((f) => f.module === nameOf(ch.comp) && f.level === 'error')).toEqual([]);
  });
});
