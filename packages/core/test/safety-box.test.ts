import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { instances, layoutItems, safetyBoxes, setFunctionParam } from '../src/index';
import { readCmodel } from '../src/node';

const REAL = `${process.env.AMR_V2_DIR ?? 'fixtures'}/10001ModelSet.cmodel`;

describe('obstacle-avoidance box (safetyAbility/safetyRound)', () => {
  it('reads centre and size from the BOX_ROUND instance', () => {
    const [b] = safetyBoxes(readCmodel('fixtures/diff-2lidar.cmodel'));
    expect(b).toMatchObject({ center: { x: 0, y: -1, z: 170 }, length: 1326, width: 1148, height: 339, usage: 'BOX_ROUND_USAGE_COMM', usageDesc: '通用车体部件' });
  });

  it('surrounds the chassis in the fixtures that fill it in', () => {
    for (const f of ['diff-2lidar', 'modelset', 'mq-q3', 'mq-q3-actuator', 'modelset-wide']) {
      const p = readCmodel(`fixtures/${f}.cmodel`);
      const [b] = safetyBoxes(p);
      const ch = layoutItems(p).find((i) => i.type === 'chassis')!;
      const cx = ch.pose.x + (ch.boxOffset?.x ?? 0);
      expect(b.center.x - b.length / 2, f).toBeLessThanOrEqual(cx - ch.shape!.l / 2);
      expect(b.center.x + b.length / 2, f).toBeGreaterThanOrEqual(cx + ch.shape!.l / 2);
      expect(b.width / 2, f).toBeGreaterThanOrEqual(ch.shape!.w / 2);
    }
  });

  it('draws nothing from the template placeholder (INT32_MIN) or a non-positive size', () => {
    const tpl = readCmodel('fixtures/default-template.cmodel');
    expect(instances(tpl).some((i) => i.slot === 'safetyAbility/safetyRound')).toBe(true);
    expect(safetyBoxes(tpl)).toEqual([]);
    const p = readCmodel('fixtures/diff-2lidar.cmodel');
    const id = instances(p).find((i) => i.slot === 'safetyAbility/safetyRound')!.id;
    setFunctionParam(p, id, 'boxwidth', 0);
    expect(safetyBoxes(p)).toEqual([]);
  });

  it('follows edits', () => {
    const p = readCmodel('fixtures/diff-2lidar.cmodel');
    const id = instances(p).find((i) => i.slot === 'safetyAbility/safetyRound')!.id;
    setFunctionParam(p, id, 'boxLength', 1500);
    expect(safetyBoxes(p)[0].length).toBe(1500);
  });

  it.skipIf(!existsSync(REAL))('10001: the box reaches behind the chassis to cover the forks', () => {
    const [b] = safetyBoxes(readCmodel(REAL));
    expect(b).toMatchObject({ center: { x: -497, y: 0, z: 422 }, length: 1328, width: 602, height: 844 });
  });
});
