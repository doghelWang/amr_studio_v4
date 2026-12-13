import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { run } from '../src/main';

const cli = (...args: string[]) => {
  const lines: string[] = [];
  const code = run(args, (s) => lines.push(s));
  return { code, text: lines.join('\n') };
};

describe('amr CLI', () => {
  it('info lists modules and links', () => {
    const { code, text } = cli('info', 'fixtures/mq-q3.cmodel');
    expect(code).toBe(0);
    expect(text).toContain('31 modules');
    expect(text).toMatch(/laser-Front\s+sensor\s+laser\s+WHST/);
    expect(text).toContain('MainController.CAN_2 ↔ servo_driver_L.CAN_1');
  });
  it('params shows a module', () => {
    const { text } = cli('params', 'fixtures/diff-2lidar.cmodel', 'laser-C200');
    expect(text).toMatch(/if\/ETH_1\/param\/ip\s+= 192\.168\.1\.111/);
  });
  it('check exits 1 on errors and 0 on a clean model', () => {
    // two drives with node ID 1 on one CANopen bus
    const broken = join(mkdtempSync(join(tmpdir(), 'amr-')), 'clash.cmodel');
    expect(cli('set', 'fixtures/diff-2lidar.cmodel', 'driver-right', 'if/CAN_1/param/nodeId', '1', '-o', broken).code).toBe(0);
    const bad = cli('check', broken);
    expect(bad.code).toBe(1);
    expect(bad.text).toContain('can.nodeId');
    expect(cli('check', 'fixtures/mq-q3.cmodel', '--level', 'error').code).toBe(0);
    expect(cli('check', 'fixtures/diff-2lidar.cmodel', '--level', 'error').code).toBe(0);
    const j = JSON.parse(cli('check', broken, '--json').text);
    expect(j.errors).toBe(1);
  });
  it('diff reports differences', () => {
    const d = cli('diff', 'fixtures/modelset.cmodel', 'fixtures/modelset-wide.cmodel');
    expect(d.code).toBe(1);
    expect(d.text).toContain('20 difference(s)');
    expect(d.text).toMatch(/wheelSpace\s+603\s+→\s+840/);
    expect(cli('diff', 'fixtures/modelset.cmodel', 'fixtures/modelset.cmodel').code).toBe(0);
  });
  it('set edits a parameter and the result fixes the finding', () => {
    const out = join(mkdtempSync(join(tmpdir(), 'amr-')), 'fixed.cmodel');
    expect(cli('set', 'fixtures/diff-2lidar.cmodel', 'driver-left', 'if/CAN_1/param/nodeId', '3', '-o', out).code).toBe(0);
    expect(readFileSync(out).length).toBeGreaterThan(1000);
    expect(cli('check', out, '--level', 'error').code).toBe(0);
    expect(cli('diff', 'fixtures/diff-2lidar.cmodel', out).text).toContain('1 difference(s)');
  });
  it('explains bad input', () => {
    expect(() => cli('params', 'fixtures/mq-q3.cmodel', 'nope')).toThrow(/No module "nope"/);
    expect(cli('wat').code).toBe(2);
  });
});

describe('amr build / extract', () => {
  it('extracts a spec and builds it back to an equivalent model', async () => {
    const { runAsync } = await import('../src/main');
    const dir = mkdtempSync(join(tmpdir(), 'amr-b-'));
    const lines: string[] = [];
    expect(await runAsync(['extract', 'fixtures/mq-q3.cmodel', '--reference', 'fixtures/mq-q3.cmodel'], (s) => lines.push(s))).toBe(0);
    const { writeFileSync } = await import('node:fs');
    writeFileSync(join(dir, 'spec.yaml'), lines.join('\n'));
    const out: string[] = [];
    expect(await runAsync(['build', join(dir, 'spec.yaml'), '-o', join(dir, 'q3.cmodel'), '--ref', 'fixtures/mq-q3.cmodel'], (s) => out.push(s))).toBe(0);
    expect(out[0]).toMatch(/31 modules, 0 error/);
    expect(cli('diff', 'fixtures/mq-q3.cmodel', join(dir, 'q3.cmodel')).text).toContain('0 difference(s)');
  });
});

describe('amr as a real Node process', () => {
  it('runs under Node\'s own ESM loader (not only under the test runner)', async () => {
    const { execFileSync } = await import('node:child_process');
    const out = execFileSync('npx', ['tsx', 'packages/cli/src/main.ts', 'info', 'fixtures/mq-q3.cmodel']).toString();
    expect(out).toContain('31 modules');
  });
});
