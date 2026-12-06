// Findings and errors carry { code, vars }; their English text must be exactly that code rendered, so another
// language rendered from the same code says the same thing.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  applyOps, CmodelError, english, findModule, MESSAGES, messageOf, openCmodel, setAttr, validate, type Finding, type Message,
} from '../src/index';

const open = (f: string) => openCmodel(new Uint8Array(readFileSync(`fixtures/${f}`)), f);
const check = (f: Finding) => {
  expect(f.message).toBe(english({ code: f.code, vars: f.vars }));
  expect(f.message, `${f.code}: unfilled placeholder`).not.toMatch(/\{\w+\}/);
};

describe('message codes', () => {
  it('every finding on every fixture, and on a model broken in many ways, renders from its code', () => {
    for (const f of readdirSync('fixtures').filter((x) => x.endsWith('.cmodel'))) validate(open(f)).findings.forEach(check);
    const p = open('mq-q3.cmodel');
    applyOps(p, [
      { op: 'set', module: 'laser-Front', path: 'if/ETH_1/param/ip', value: '192.168.1.86' }, // IP clash with laser-Back
      { op: 'set', module: 'servo_driver_R', path: 'if/CAN_1/param/nodeId', value: 1 },
      { op: 'remove', module: 'motor_L' },
      { op: 'remove', module: 'battery' },
      { op: 'pose', module: 'laser-Front', yaw: 90 },
    ]);
    const found = validate(p).findings;
    expect(new Set(found.map((f) => f.code)).size).toBeGreaterThan(5);
    found.forEach(check);
  });

  it('errors carry their code; a failed batch step nests the cause', () => {
    const p = open('mq-q3.cmodel');
    const caught = (fn: () => void): Message => { try { fn(); } catch (err) { return messageOf(err); } throw new Error('did not throw'); };
    const m1 = caught(() => setAttr(p, findModule(p, 'laser-Front')!, 'if/ETH_1/param/port', 'abc'));
    expect(m1).toEqual({ code: 'edit.expectsNumber', vars: { key: 'port' } });
    const m2 = caught(() => applyOps(p, [{ op: 'rename', module: 'laser-Front', to: 'laser-Back' }]));
    expect(m2.code).toBe('edit.batch');
    expect((m2.vars.detail as Message).code).toBe('edit.nameTaken');
    expect(english(m2)).toBe('operation 1 (rename): A module named "laser-Back" already exists');
    const m3 = caught(() => openCmodel(new Uint8Array([1, 2, 3])));
    expect(m3.code).toBe('file.notZip');
    expect(messageOf(new Error('plain'))).toEqual({ code: 'raw', vars: { text: 'plain' } });
    expect(new CmodelError('file.notZip').message).toBe(MESSAGES['file.notZip']);
  });
});
