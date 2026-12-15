import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { activeParams, addFunction, instances, setFunctionParam, slots, type Project } from '../src/index';
import { readCmodel } from '../src/node';

const FIXTURES = ['default-template', 'diff-2lidar', 'modelset', 'modelset-wide', 'mq-q3', 'mq-q3-actuator'].map((f) => `fixtures/${f}.cmodel`);
const REAL = ['10001', '10003'].map((n) => `${process.env.AMR_V2_DIR ?? 'fixtures'}/${n}ModelSet.cmodel`).filter(existsSync);

/** For every instance: what the current choices select is exactly what the model stores. */
function checkAll(p: Project): number {
  const lib = slots(p);
  let n = 0;
  for (const i of instances(p)) {
    const v = lib.find((s) => s.slot === i.slot)?.variants.find((x) => x.key === i.variant);
    if (!v) continue;
    expect(activeParams(v.params, i.params).map((a) => a.spec.key).sort(), `${i.id} (${i.variant})`).toEqual(Object.keys(i.params).sort());
    n++;
  }
  return n;
}

describe('conditional function parameters', () => {
  it('keep the library description; the branch they belong to is structured data', () => {
    for (const f of FIXTURES) {
      for (const s of slots(readCmodel(f))) for (const v of s.variants) for (const ps of v.params) {
        expect(ps.desc).not.toMatch(/\(when /);
        for (const path of ps.when ?? []) expect(path.length).toBeGreaterThan(0);
      }
    }
  });

  it.each(FIXTURES)('%s: the parameters that apply are exactly the stored ones', (f) => {
    expect(checkAll(readCmodel(f))).toBeGreaterThan(0);
  });

  it('follow a nested choice when it is switched', () => {
    const p = readCmodel('fixtures/modelset.cmodel');
    const lib = slots(p);
    let switched = 0;
    for (const i of instances(p)) {
      const v = lib.find((s) => s.slot === i.slot)?.variants.find((x) => x.key === i.variant);
      for (const c of (v?.params ?? []).filter((x) => x.type === 'choice' && i.params[x.key] !== undefined)) {
        const other = c.options!.find((o) => o.key !== i.params[c.key]);
        if (!other) continue;
        setFunctionParam(p, i.id, c.key, other.key);
        switched++;
        break;
      }
    }
    expect(switched).toBeGreaterThan(0);
    checkAll(p);
  });

  it('children come right after the choice they depend on, one level deeper', () => {
    const p = readCmodel('fixtures/modelset.cmodel');
    const lib = slots(p);
    for (const i of instances(p)) {
      const v = lib.find((s) => s.slot === i.slot)?.variants.find((x) => x.key === i.variant);
      const tree = activeParams(v?.params ?? [], i.params);
      tree.forEach((a, k) => {
        if (a.depth === 0) return;
        const parent = tree.slice(0, k).reverse().find((b) => b.depth === a.depth - 1);
        expect(parent?.spec.type, `${i.id}: ${a.spec.key}`).toBe('choice');
      });
    }
  });

  it('a new instance shows its default branch', () => {
    const p = readCmodel('fixtures/modelset.cmodel');
    const s = slots(p).find((x) => x.variants.some((v) => v.params.some((ps) => ps.when)))!;
    const v = s.variants.find((x) => x.params.some((ps) => ps.when) && !x.params.some((ps) => ps.accepts))
      ?? s.variants.find((x) => x.params.some((ps) => ps.when))!;
    let k: string;
    try { k = addFunction(p, s.slot, v.key, {}); } catch { return; } // a variant that needs a module reference
    const i = instances(p).find((x) => x.key === k)!;
    expect(activeParams(v.params, {}).map((a) => a.spec.key).sort()).toEqual(Object.keys(i.params).sort());
  });
});

describe.skipIf(!REAL.length)('real V2.0 files', () => {
  it.each(REAL)('%s: the lift actor reads as a tree without condition text', (f) => {
    const p = readCmodel(f);
    checkAll(p);
    const lift = instances(p).find((i) => i.func === 'actorAbility' && i.variant === 'lift')!;
    const v = slots(p).find((s) => s.slot === lift.slot)!.variants.find((x) => x.key === 'lift')!;
    const tree = activeParams(v.params, lift.params).map((a) => `${a.depth}:${a.spec.key}`);
    expect(tree.slice(0, 4)).toEqual(['0:ctrlType', '1:application', '2:func_param', '3:default_vel']);
    expect(tree).toContain('3:neg_limit_io_sensor');
    expect(tree).toContain('3:block_wide');
  });
});
