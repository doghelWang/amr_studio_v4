/**
 * Independent chassis dynamics estimator: derives recommended speed, acceleration, deceleration and rotation
 * limits (Idle and Full Load) from vehicle mass, payload, wheel geometry and drive-train motor parameters.
 * Pure read-only calculation returning standard `Op[]` for `applyOps`; never guesses missing motor ratings.
 */
import type { Project } from '../codec/cmodel';
import type { Op } from './batch';
import { absolutePose, drivingMotorParts, driveTrains } from './vehicle';
import { mainTypeOf, modules, nameOf, rows, shapeOf, type AttrRow, type ModuleRef } from './view';

const G = 9.81;

export interface DynamicsAssumptions {
  /** Static tyre-to-floor friction coefficient μ (typical epoxy/concrete: 0.35–0.50). */
  friction: number;
  /** Cargo-to-deck friction limit μ_cargo for full-load deceleration without payload slip. */
  cargoFriction: number;
  /** Fraction of vehicle normal force carried by driven wheels (0 < α ≤ 1). */
  driveLoadShare: number;
  /** Mechanical transmission efficiency η of gearbox + wheel (0 < η ≤ 1). */
  transmissionEfficiency: number;
  /** Rolling resistance coefficient C_rr (typical polyurethane/rubber on flat floor: 0.015–0.025). */
  rollingResistance: number;
  /** Speed utilisation factor for idle travel (fraction of theoretical motor top speed). */
  idleSpeedFactor: number;
  /** Speed utilisation factor for full-load travel (fraction of theoretical motor top speed). */
  fullSpeedFactor: number;
  /** Ratio of normal deceleration to available acceleration/grip budget. */
  decelRatio: number;
  /** Multiplier for obstacle-avoidance deceleration over normal deceleration (still capped by grip). */
  avoidDecelRatio: number;
  /** When true and a motor specifies overCurrCoef > 1, scale driving torque by overCurrCoef. */
  usePeakTorque: boolean;
}

export const DEFAULT_ASSUMPTIONS: Readonly<DynamicsAssumptions> = {
  friction: 0.4,
  cargoFriction: 0.25,
  driveLoadShare: 0.6,
  transmissionEfficiency: 0.88,
  rollingResistance: 0.02,
  idleSpeedFactor: 0.85,
  fullSpeedFactor: 0.75,
  decelRatio: 0.85,
  avoidDecelRatio: 1.35,
  usePeakTorque: false,
};

export type MissingField =
  | 'chassis'
  | 'selfWeight'
  | 'loadWeight'
  | 'wheels'
  | 'wheelRadius'
  | 'motorRpm'
  | 'gearRatio'
  | 'motorTorque'
  | 'wheelGeometry'
  /** no footprint (shape or offsets): rotational inertia, and with it the rotation limits, cannot be computed */
  | 'footprint'
  /** a rotation field's unit disagrees with the other rotation fields of the chassis: no value is proposed for it */
  | 'angularUnit';

export type LimitingFactor =
  | 'motorSpeed'
  | 'motorTorque'
  | 'groundGrip'
  | 'cargoGrip'
  | 'inertia'
  | 'fieldRange'
  | 'geometry';

export interface WheelDriveInput {
  wheelName: string;
  wheelRadiusMm?: number;
  motorName?: string;
  motorRpm?: number;
  gearRatio?: number;
  torqueNm?: number;
  overCurrCoef?: number;
  pose: { x: number; y: number };
}

export interface DynamicsInputs {
  chassisName?: string;
  selfWeightKg?: number;
  loadWeightKg?: number;
  climbingAngleDeg: number;
  wheelSpaceMm?: number;
  footprint: { head?: number; tail?: number; left?: number; right?: number; l?: number; w?: number };
  wheels: WheelDriveInput[];
  missing: MissingField[];
}

export interface DynamicsOverrides {
  selfWeightKg?: number;
  loadWeightKg?: number;
  climbingAngleDeg?: number;
  /** Rated torque per driving motor (N·m) when the model leaves motor torque at 0 or absent. */
  motorTorqueNm?: number;
}

export interface PerformanceItem {
  id: string;
  path: string;
  key: string;
  desc: string;
  load: 'idle' | 'full' | 'common';
  current?: number;
  recommended: number;
  unit: string;
  min?: number;
  max?: number;
  clamped: boolean;
  limiter: LimitingFactor;
  formula: string;
}

export interface PerformanceSummary {
  selfWeightKg?: number;
  loadWeightKg?: number;
  totalWeightKg?: number;
  climbingAngleDeg: number;
  drivenWheels: number;
  minWheelRadiusMm?: number;
  effectiveLeverMm?: number;
  outerRadiusMm?: number;
  inertiaIdleKgM2?: number;
  inertiaFullKgM2?: number;
  theoreticalSpeedMmS?: number;
  driveForceN?: number;
  gripForceIdleN?: number;
  gripForceFullN?: number;
}

export interface PerformanceEstimate {
  chassisName?: string;
  summary: PerformanceSummary;
  missing: MissingField[];
  items: PerformanceItem[];
}

const numRow = (list: AttrRow[], re: RegExp): AttrRow | undefined => list.find((r) => re.test(r.key));
const posNum = (r: AttrRow | undefined): number | undefined => {
  if (!r || r.value === '' || typeof r.value === 'boolean') return undefined;
  const n = Number(r.value);
  return Number.isFinite(n) && n > 0 ? n : undefined;
};
const anyNum = (r: AttrRow | undefined): number | undefined => {
  if (!r || r.value === '' || typeof r.value === 'boolean') return undefined;
  const n = Number(r.value);
  return Number.isFinite(n) ? n : undefined;
};
const round1 = (n: number) => Math.round(n * 10) / 10;
const roundInt = (n: number) => Math.round(n);
const isRadUnit = (unit: string) => /rad/i.test(unit);
const toDeg = (rad: number) => (rad * 180) / Math.PI;

/** Extract mass, geometry and drive-train inputs from the project without guessing missing values. */
export function extractDynamicsInputs(p: Project): DynamicsInputs {
  const mods = modules(p);
  const chassis = mods.find((m) => mainTypeOf(m.comp) === 'chassis' && !m.comp.bool_disable)
    ?? mods.find((m) => mainTypeOf(m.comp) === 'chassis');
  const chRows = chassis ? rows(chassis.comp) : [];
  const shape = chassis ? shapeOf(chassis.comp) : undefined;

  const selfWeightKg = posNum(numRow(chRows, /^selfWeight$/));
  const loadWeightKg = posNum(numRow(chRows, /^totalLoadWeight$/));
  const climbingAngleDeg = anyNum(numRow(chRows, /^maxClimbingAngle$/)) ?? 0;
  const wheelSpaceMm = posNum(numRow(chRows, /^wheelSpace$/));

  const footprint = {
    head: posNum(numRow(chRows, /^headOffset\s*\(Idle\)$/)),
    tail: posNum(numRow(chRows, /^tailOffset\s*\(Idle\)$/)),
    left: posNum(numRow(chRows, /^leftOffset\s*\(Idle\)$/)),
    right: posNum(numRow(chRows, /^rightOffset\s*\(Idle\)$/)),
    l: shape?.l,
    w: shape?.w,
  };

  const trains = driveTrains(p).filter((t) => !t.wheel.comp.bool_disable);
  const wheels: WheelDriveInput[] = trains.map((t) => {
    const wRows = rows(t.wheel.comp);
    const radius = posNum(numRow(wRows, /^wheelRadius$/));
    // the motor that drives the wheel: a steer wheel also names its steering motor (relateRotMotor), listed first
    const motorPart = drivingMotorParts(t).find((part) => !part.module!.comp.bool_disable);
    const motor: ModuleRef | undefined = motorPart?.module;
    const mRows = motor ? rows(motor.comp) : [];
    const pose = absolutePose(p, t.wheel);
    return {
      wheelName: nameOf(t.wheel.comp),
      wheelRadiusMm: radius,
      motorName: motor ? nameOf(motor.comp) : undefined,
      motorRpm: posNum(numRow(mRows, /^RPM$/)),
      gearRatio: posNum(numRow(mRows, /^gearRatio$/)),
      torqueNm: posNum(numRow(mRows, /^torque$/)),
      overCurrCoef: posNum(numRow(mRows, /^overCurrCoef$/)),
      pose: { x: pose.x, y: pose.y },
    };
  });

  const missing: MissingField[] = [];
  if (!chassis) missing.push('chassis');
  if (selfWeightKg === undefined) missing.push('selfWeight');
  if (loadWeightKg === undefined) missing.push('loadWeight');
  if (wheels.length === 0) missing.push('wheels');
  else {
    if (wheels.every((w) => w.wheelRadiusMm === undefined)) missing.push('wheelRadius');
    if (wheels.every((w) => w.motorRpm === undefined)) missing.push('motorRpm');
    if (wheels.every((w) => w.gearRatio === undefined)) missing.push('gearRatio');
    if (wheels.every((w) => w.torqueNm === undefined)) missing.push('motorTorque');
    const maxLever = Math.max(0, ...wheels.map((w) => Math.hypot(w.pose.x, w.pose.y)));
    if (!wheelSpaceMm && maxLever < 10) missing.push('wheelGeometry');
  }

  return {
    chassisName: chassis ? nameOf(chassis.comp) : undefined,
    selfWeightKg,
    loadWeightKg,
    climbingAngleDeg,
    wheelSpaceMm,
    footprint,
    wheels,
    missing,
  };
}

/**
 * Compute recommended chassis performance parameters from the model + user mass/torque overrides + assumptions.
 * Only emits recommendations for parameters whose physical inputs are actually present (never fabricates).
 */
export function estimateChassisPerformance(
  p: Project,
  overrides: DynamicsOverrides = {},
  partialAssumptions: Partial<DynamicsAssumptions> = {},
): PerformanceEstimate {
  const raw = extractDynamicsInputs(p);
  const chassis = modules(p).find((m) => mainTypeOf(m.comp) === 'chassis' && !m.comp.bool_disable)
    ?? modules(p).find((m) => mainTypeOf(m.comp) === 'chassis');
  const chRows = chassis ? rows(chassis.comp) : [];

  const a: DynamicsAssumptions = {
    ...DEFAULT_ASSUMPTIONS,
    ...(raw.wheels.length >= 4 && partialAssumptions.driveLoadShare === undefined ? { driveLoadShare: 1.0 } : {}),
    ...partialAssumptions,
  };

  const selfWeightKg = overrides.selfWeightKg !== undefined && overrides.selfWeightKg > 0 ? overrides.selfWeightKg : raw.selfWeightKg;
  const loadWeightKg = overrides.loadWeightKg !== undefined && overrides.loadWeightKg >= 0 ? overrides.loadWeightKg : raw.loadWeightKg;
  const climbingAngleDeg = overrides.climbingAngleDeg !== undefined && overrides.climbingAngleDeg >= 0 ? overrides.climbingAngleDeg : raw.climbingAngleDeg;
  const totalWeightKg = selfWeightKg !== undefined && loadWeightKg !== undefined ? selfWeightKg + loadWeightKg : undefined;

  const missing: MissingField[] = [];
  if (!chassis) missing.push('chassis');
  if (selfWeightKg === undefined) missing.push('selfWeight');
  if (loadWeightKg === undefined) missing.push('loadWeight');
  if (raw.wheels.length === 0) missing.push('wheels');

  const radii = raw.wheels.map((w) => w.wheelRadiusMm).filter((v): v is number => v !== undefined);
  const minWheelRadiusMm = radii.length ? Math.min(...radii) : undefined;
  if (raw.wheels.length > 0 && minWheelRadiusMm === undefined) missing.push('wheelRadius');

  // Theoretical linear top speed: limited by the slowest driven wheel
  const wheelSpeeds = raw.wheels
    .filter((w) => w.wheelRadiusMm && w.motorRpm && w.gearRatio)
    .map((w) => (w.motorRpm! / w.gearRatio! / 60) * 2 * Math.PI * w.wheelRadiusMm!);
  const theoreticalSpeedMmS = wheelSpeeds.length ? Math.min(...wheelSpeeds) : undefined;
  if (raw.wheels.length > 0 && wheelSpeeds.length === 0) {
    if (raw.wheels.every((w) => w.motorRpm === undefined)) missing.push('motorRpm');
    if (raw.wheels.every((w) => w.gearRatio === undefined)) missing.push('gearRatio');
  }

  // Total tractive force across driven wheels (N)
  const wheelForces = raw.wheels
    .map((w) => {
      const torque = w.torqueNm ?? (overrides.motorTorqueNm && overrides.motorTorqueNm > 0 ? overrides.motorTorqueNm : undefined);
      if (!torque || !w.gearRatio || !w.wheelRadiusMm) return undefined;
      const mult = a.usePeakTorque && w.overCurrCoef && w.overCurrCoef > 1 ? w.overCurrCoef : 1;
      return (torque * mult * w.gearRatio * a.transmissionEfficiency) / (w.wheelRadiusMm / 1000);
    })
    .filter((v): v is number => v !== undefined);
  const driveForceN = wheelForces.length ? wheelForces.reduce((s, x) => s + x, 0) : undefined;
  if (raw.wheels.length > 0 && driveForceN === undefined) missing.push('motorTorque');

  // Effective rotation lever arm (mm): half track for differential, or max wheel radius from motion centre
  const maxPoseLever = Math.max(0, ...raw.wheels.map((w) => Math.hypot(w.pose.x, w.pose.y)));
  const effectiveLeverMm = raw.wheelSpaceMm ? raw.wheelSpaceMm / 2 : maxPoseLever >= 10 ? maxPoseLever : undefined;
  if (raw.wheels.length > 0 && effectiveLeverMm === undefined) missing.push('wheelGeometry');

  const gripForceIdleN = selfWeightKg !== undefined ? a.friction * a.driveLoadShare * selfWeightKg * G : undefined;
  const gripForceFullN = totalWeightKg !== undefined ? a.friction * a.driveLoadShare * totalWeightKg * G : undefined;

  const items: PerformanceItem[] = [];
  const push = (
    id: string,
    rowRe: RegExp,
    load: PerformanceItem['load'],
    rawValue: number,
    limiter: LimitingFactor,
    formula: string,
    precision: 'int' | 'one' = 'int',
  ) => {
    const r = numRow(chRows, rowRe);
    if (!r || !Number.isFinite(rawValue) || rawValue <= 0) return;
    let val = precision === 'one' ? round1(rawValue) : roundInt(rawValue);
    let clamped = false;
    let finalLimiter = limiter;
    if (r.min !== undefined && r.max !== undefined && r.max > r.min) {
      if (val > r.max) { val = r.max; clamped = true; finalLimiter = 'fieldRange'; }
      if (val < r.min) { val = r.min; clamped = true; finalLimiter = 'fieldRange'; }
    }
    items.push({
      id,
      path: r.path,
      key: r.key,
      desc: r.desc || r.key,
      load,
      current: anyNum(r),
      recommended: val,
      unit: r.unit,
      min: r.min !== undefined && r.max !== undefined && r.max > r.min ? r.min : undefined,
      max: r.min !== undefined && r.max !== undefined && r.max > r.min ? r.max : undefined,
      clamped,
      limiter: finalLimiter,
      formula,
    });
  };

  // 1. Linear speeds (mm/s)
  let vIdle: number | undefined;
  let vFull: number | undefined;
  if (theoreticalSpeedMmS !== undefined) {
    vIdle = theoreticalSpeedMmS * a.idleSpeedFactor;
    vFull = theoreticalSpeedMmS * a.fullSpeedFactor;
    push('maxSpeed.idle', /^maxSpeed\s*\(Idle\)$/, 'idle', vIdle, 'motorSpeed', `${roundInt(theoreticalSpeedMmS)} × ${a.idleSpeedFactor}`);
    push('maxSpeed.full', /^maxSpeed\s*\(Full Load\)$/, 'full', vFull, 'motorSpeed', `${roundInt(theoreticalSpeedMmS)} × ${a.fullSpeedFactor}`);
  }

  // 2. Linear acceleration & deceleration on flat floor (mm/s²); climbingAngle is a peak-grade capability, not flat-floor drag
  const linearDynamics = (massKg: number, gripN: number, isFull: boolean) => {
    if (driveForceN === undefined || massKg <= 0) return undefined;
    const resistN = massKg * G * a.rollingResistance;
    const usableN = Math.min(driveForceN, gripN);
    const accelLimiter: LimitingFactor = driveForceN <= gripN ? 'motorTorque' : 'groundGrip';
    const netN = Math.max(0, usableN - resistN);
    const accMmS2 = (netN / massKg) * 1000;

    // Deceleration: bounded by grip, motor/braking budget, and cargo slip when loaded
    const gripDecMmS2 = (gripN / massKg) * 1000;
    const baseDec = accMmS2 * a.decelRatio;
    const cargoCapMmS2 = isFull ? a.cargoFriction * G * 1000 : Infinity;
    let decMmS2 = Math.min(baseDec > 0 ? baseDec : gripDecMmS2 * a.decelRatio, gripDecMmS2, cargoCapMmS2);
    let decLimiter: LimitingFactor = accelLimiter;
    if (isFull && decMmS2 === cargoCapMmS2) decLimiter = 'cargoGrip';
    else if (decMmS2 === gripDecMmS2) decLimiter = 'groundGrip';

    const avoidRaw = decMmS2 * a.avoidDecelRatio;
    const avoidCap = gripDecMmS2 * 0.95;
    const avoidMmS2 = Math.min(avoidRaw, avoidCap);
    const avoidLimiter: LimitingFactor = avoidRaw > avoidCap ? 'groundGrip' : decLimiter;
    return { accMmS2, accelLimiter, decMmS2, decLimiter, avoidMmS2, avoidLimiter, resistN };
  };

  const idleDyn = selfWeightKg !== undefined && gripForceIdleN !== undefined ? linearDynamics(selfWeightKg, gripForceIdleN, false) : undefined;
  const fullDyn = totalWeightKg !== undefined && gripForceFullN !== undefined ? linearDynamics(totalWeightKg, gripForceFullN, true) : undefined;

  if (idleDyn && idleDyn.accMmS2 > 0) {
    push('maxAcceleration.idle', /^maxAcceleration\s*\(Idle\)$/, 'idle', idleDyn.accMmS2, idleDyn.accelLimiter, `min(${roundInt(driveForceN!)}N, ${roundInt(gripForceIdleN!)}N) − ${roundInt(idleDyn.resistN)}N / ${selfWeightKg}kg`);
    push('maxDeceleration.idle', /^maxDeceleration\s*\(Idle\)$/, 'idle', idleDyn.decMmS2, idleDyn.decLimiter, `${roundInt(idleDyn.accMmS2)} × ${a.decelRatio}`);
    push('avoidMaxDec.idle', /^avoidMaxDec\s*\(Idle\)$/, 'idle', idleDyn.avoidMmS2, idleDyn.avoidLimiter, `min(${roundInt(idleDyn.decMmS2)} × ${a.avoidDecelRatio}, 0.95·μ·α·g)`);
  }
  if (fullDyn && fullDyn.accMmS2 > 0) {
    push('maxAcceleration.full', /^maxAcceleration\s*\(Full Load\)$/, 'full', fullDyn.accMmS2, fullDyn.accelLimiter, `min(${roundInt(driveForceN!)}N, ${roundInt(gripForceFullN!)}N) − ${roundInt(fullDyn.resistN)}N / ${totalWeightKg}kg`);
    push('maxDeceleration.full', /^maxDeceleration\s*\(Full Load\)$/, 'full', fullDyn.decMmS2, fullDyn.decLimiter, `min(${roundInt(fullDyn.accMmS2)} × ${a.decelRatio}, μ_cargo·g)`);
    push('avoidMaxDec.full', /^avoidMaxDec\s*\(Full Load\)$/, 'full', fullDyn.avoidMmS2, fullDyn.avoidLimiter, `min(${roundInt(fullDyn.decMmS2)} × ${a.avoidDecelRatio}, 0.95·μ·α·g)`);
  }

  // 3. Angular speed & angular acceleration/deceleration (auto-adapting °/s vs rad/s units)
  const leverM = effectiveLeverMm ? effectiveLeverMm / 1000 : undefined;
  // The rotation fields of one chassis share a unit family. A field labelled otherwise (diff-2lidar: avoidRotMaxAngDec
  // "rad/s2" = 500 beside seven °/s fields; 500 rad/s² would be ~28 600 °/s²) has a label that cannot be trusted, and a
  // value written in the wrong unit would be off by 57×: no value is proposed for it.
  const angularRows = chRows.filter((r) => /^(rotateMaxAng|avoidRotMaxAng)/.test(r.key) && r.unit);
  const radCount = angularRows.filter((r) => isRadUnit(r.unit)).length;
  const majorityRad = radCount * 2 > angularRows.length;
  const pushAngular = (id: string, rowRe: RegExp, load: 'idle' | 'full', radVal: number, limiter: LimitingFactor, formula: string) => {
    const r = numRow(chRows, rowRe);
    if (!r) return;
    const useRad = isRadUnit(r.unit);
    if (angularRows.length > 1 && useRad !== majorityRad && radCount > 0 && radCount < angularRows.length) {
      if (!missing.includes('angularUnit')) missing.push('angularUnit');
      return;
    }
    push(id, rowRe, load, useRad ? radVal : toDeg(radVal), limiter, formula, useRad ? 'one' : 'int');
  };

  if (leverM && vIdle !== undefined && vFull !== undefined) {
    const wIdleRad = (vIdle / 1000) / leverM;
    const wFullRad = (vFull / 1000) / leverM;
    pushAngular('rotateMaxAngSpeed.idle', /^rotateMaxAngSpeed\s*\(Idle\)$/, 'idle', wIdleRad, 'motorSpeed', `${roundInt(vIdle)} / ${roundInt(effectiveLeverMm!)} mm`);
    pushAngular('rotateMaxAngSpeed.full', /^rotateMaxAngSpeed\s*\(Full Load\)$/, 'full', wFullRad, 'motorSpeed', `${roundInt(vFull)} / ${roundInt(effectiveLeverMm!)} mm`);
  }

  const hHalf = Math.max(raw.footprint.head ?? 0, raw.footprint.tail ?? 0);
  const wHalf = Math.max(raw.footprint.left ?? 0, raw.footprint.right ?? 0);
  // footprint from the model only (shape, else offsets); without one there is no inertia: missing, not guessed
  const lMm = raw.footprint.l || (raw.footprint.head ?? 0) + (raw.footprint.tail ?? 0) || undefined;
  const wMm = raw.footprint.w || (raw.footprint.left ?? 0) + (raw.footprint.right ?? 0) || undefined;
  const outerRadiusMm = hHalf > 0 && wHalf > 0 ? Math.hypot(hHalf, wHalf) : lMm && wMm ? Math.hypot(lMm / 2, wMm / 2) : undefined;
  if (chassis && (!lMm || !wMm)) missing.push('footprint');
  const inertiaOf = (massKg: number) => (lMm && wMm ? (massKg * ((lMm / 1000) ** 2 + (wMm / 1000) ** 2)) / 12 : undefined);
  const inertiaIdleKgM2 = selfWeightKg !== undefined ? inertiaOf(selfWeightKg) : undefined;
  const inertiaFullKgM2 = totalWeightKg !== undefined ? inertiaOf(totalWeightKg) : undefined;

  const angularDynamics = (massKg: number, dyn: NonNullable<ReturnType<typeof linearDynamics>>, gripN: number, isFull: boolean) => {
    const inertia = inertiaOf(massKg);
    if (!leverM || driveForceN === undefined || inertia === undefined || outerRadiusMm === undefined) return undefined;
    const outerM = outerRadiusMm / 1000;
    const torqueUsable = Math.min(driveForceN, gripN) * leverM;
    const torqueGrip = gripN * leverM;
    const alphaInertia = inertia > 0 ? torqueUsable / inertia : Infinity;
    const alphaGripInertia = inertia > 0 ? torqueGrip / inertia : Infinity;
    const alphaLinear = (dyn.accMmS2 / 1000) / leverM;
    const alphaRad = Math.min(alphaLinear, alphaInertia);
    const accLimiter: LimitingFactor = alphaInertia < alphaLinear ? 'inertia' : dyn.accelLimiter;

    // Rotational deceleration: bounded by wheel braking (d/r), rotational inertia (τ·k_dec/I), and outer-edge cargo slip (μ_cargo·g/R_outer)
    const decWheelRad = (dyn.decMmS2 / 1000) / leverM;
    const decInertiaRad = alphaInertia * a.decelRatio;
    const decCargoRad = isFull && outerM > 0 ? (a.cargoFriction * G) / outerM : Infinity;
    const decRad = Math.min(decWheelRad, decInertiaRad, decCargoRad);
    let decLimiter: LimitingFactor = dyn.decLimiter;
    if (isFull && decRad === decCargoRad) decLimiter = 'cargoGrip';
    else if (decRad === decInertiaRad && decInertiaRad < decWheelRad) decLimiter = 'inertia';

    // Obstacle-avoidance rotational deceleration: scaled from normal rotational decel, capped by wheel grip and rotational grip inertia
    const avoidRawRad = decRad * a.avoidDecelRatio;
    const avoidWheelCapRad = (dyn.avoidMmS2 / 1000) / leverM;
    const avoidInertiaCapRad = alphaGripInertia * 0.95;
    const avoidRad = Math.max(decRad, Math.min(avoidRawRad, avoidWheelCapRad, avoidInertiaCapRad));
    let avoidLimiter: LimitingFactor = decLimiter;
    if (avoidRawRad > Math.min(avoidWheelCapRad, avoidInertiaCapRad)) {
      avoidLimiter = avoidInertiaCapRad < avoidWheelCapRad ? 'inertia' : 'groundGrip';
    }
    return { alphaRad, accLimiter, decRad, decLimiter, avoidRad, avoidLimiter };
  };

  if (idleDyn && selfWeightKg !== undefined && gripForceIdleN !== undefined) {
    const ang = angularDynamics(selfWeightKg, idleDyn, gripForceIdleN, false);
    if (ang && ang.alphaRad > 0) {
      pushAngular('rotateMaxAngAcceleration.idle', /^rotateMaxAngAcceleration\s*\(Idle\)$/, 'idle', ang.alphaRad, ang.accLimiter, `min(a/r, τ/I)`);
      pushAngular('rotateMaxAngDeceleration.idle', /^rotateMaxAngDeceleration\s*\(Idle\)$/, 'idle', ang.decRad, ang.decLimiter, `min(d/r, τ·${a.decelRatio}/I)`);
      pushAngular('avoidRotMaxAngDec.idle', /^avoidRotMaxAngDec\s*\(Idle\)$/, 'idle', ang.avoidRad, ang.avoidLimiter, `min(α_dec×${a.avoidDecelRatio}, d_avoid/r, 0.95·τ_grip/I)`);
    }
  }
  if (fullDyn && totalWeightKg !== undefined && gripForceFullN !== undefined) {
    const ang = angularDynamics(totalWeightKg, fullDyn, gripForceFullN, true);
    if (ang && ang.alphaRad > 0) {
      pushAngular('rotateMaxAngAcceleration.full', /^rotateMaxAngAcceleration\s*\(Full Load\)$/, 'full', ang.alphaRad, ang.accLimiter, `min(a/r, τ/I)`);
      pushAngular('rotateMaxAngDeceleration.full', /^rotateMaxAngDeceleration\s*\(Full Load\)$/, 'full', ang.decRad, ang.decLimiter, `min(d/r, τ·${a.decelRatio}/I, μ_cargo·g/R_outer)`);
      pushAngular('avoidRotMaxAngDec.full', /^avoidRotMaxAngDec\s*\(Full Load\)$/, 'full', ang.avoidRad, ang.avoidLimiter, `min(α_dec×${a.avoidDecelRatio}, d_avoid/r, 0.95·τ_grip/I)`);
    }
  }

  // 4. Rotation diameter from footprint offsets (consistent with chassis.rotateDiameter check rule)
  if (hHalf > 0 && wHalf > 0) {
    const diag = 2 * Math.hypot(hHalf, wHalf);
    push('rotateDiameter', /^rotateDiameter$/, 'common', diag, 'geometry', `2·√(${hHalf}² + ${wHalf}²)`, 'one');
  }

  return {
    chassisName: raw.chassisName,
    summary: {
      selfWeightKg,
      loadWeightKg,
      totalWeightKg,
      climbingAngleDeg,
      drivenWheels: raw.wheels.length,
      minWheelRadiusMm,
      effectiveLeverMm,
      outerRadiusMm: outerRadiusMm !== undefined ? round1(outerRadiusMm) : undefined,
      inertiaIdleKgM2: inertiaIdleKgM2 !== undefined ? round1(inertiaIdleKgM2) : undefined,
      inertiaFullKgM2: inertiaFullKgM2 !== undefined ? round1(inertiaFullKgM2) : undefined,
      theoreticalSpeedMmS: theoreticalSpeedMmS !== undefined ? round1(theoreticalSpeedMmS) : undefined,
      driveForceN: driveForceN !== undefined ? round1(driveForceN) : undefined,
      gripForceIdleN: gripForceIdleN !== undefined ? round1(gripForceIdleN) : undefined,
      gripForceFullN: gripForceFullN !== undefined ? round1(gripForceFullN) : undefined,
    },
    missing,
    items,
  };
}

/** Build standard batch operations (`Op[]`) for selected estimated items plus mass fields present on the chassis. */
export function buildPerformanceOps(
  p: Project,
  estimate: PerformanceEstimate,
  selectedIds?: Set<string>,
  opts: { writeWeights?: boolean } = {},
): Op[] {
  if (!estimate.chassisName) return [];
  const chassis = modules(p).find((m) => nameOf(m.comp) === estimate.chassisName);
  if (!chassis) return [];
  const chRows = rows(chassis.comp);
  const ops: Op[] = [];

  if (opts.writeWeights !== false) {
    const addWeight = (re: RegExp, val: number | undefined) => {
      if (val === undefined) return;
      const r = numRow(chRows, re);
      if (r && Number(r.value) !== val) ops.push({ op: 'set', module: estimate.chassisName!, path: r.path, value: val });
    };
    addWeight(/^selfWeight$/, estimate.summary.selfWeightKg);
    addWeight(/^totalLoadWeight$/, estimate.summary.loadWeightKg);
    addWeight(/^maxClimbingAngle$/, estimate.summary.climbingAngleDeg);
  }

  for (const item of estimate.items) {
    if (selectedIds && !selectedIds.has(item.id)) continue;
    ops.push({ op: 'set', module: estimate.chassisName, path: item.path, value: item.recommended });
  }
  return ops;
}
