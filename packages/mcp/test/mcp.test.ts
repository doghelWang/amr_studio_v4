import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path, { join } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { beforeAll, describe, expect, it } from 'vitest';
import YAML from 'yaml';
import { createServer } from '../src/server';
import { Workspace } from '../src/workspace';
import { FsStore, insideRoot, nodeHost } from '../src/node-host';
import { startStudio } from '../src/studio';

const REFS = ['diff-2lidar', 'modelset', 'mq-q3', 'mq-q3-actuator'].map((f) => join(process.cwd(), 'fixtures', `${f}.cmodel`));
const sha = (f: string) => createHash('sha256').update(readFileSync(f)).digest('hex');

let client: Client;
let root: string;

/** Call a tool; returns [summary line, parsed JSON payload] or throws with the tool's error text. */
async function call(name: string, args: Record<string, unknown> = {}): Promise<[string, any]> {
  const r = (await client.callTool({ name, arguments: args })) as { isError?: boolean; content: { text: string }[] };
  const text = r.content[0].text;
  if (r.isError) throw new Error(text);
  const nl = text.indexOf('\n');
  return nl < 0 ? [text, undefined] : [text.slice(0, nl), JSON.parse(text.slice(nl + 1))];
}

beforeAll(async () => {
  root = mkdtempSync(join(tmpdir(), 'amr-ws-'));
  const ws = new Workspace(new FsStore(root), nodeHost(REFS));
  await ws.init();
  const server = createServer(ws);
  const [a, b] = InMemoryTransport.createLinkedPair();
  await server.connect(a);
  client = new Client({ name: 'test', version: '1' });
  await client.connect(b);
});

describe('server surface', () => {
  it('lists tools, resources and the interview prompt', async () => {
    const tools = (await client.listTools()).tools.map((t) => t.name).sort();
    expect(tools).toEqual(['add_reference', 'apply_spec', 'check_spec', 'confirm_values', 'describe_model', 'diff_models', 'edit_model', 'estimate_performance', 'export_model', 'extract_spec', 'find_params', 'get_module', 'get_template', 'history', 'list_function_slots', 'list_models', 'list_references', 'new_model', 'open_in_studio', 'open_model', 'review_values', 'save_model', 'search_catalog', 'undo', 'validate']);
    expect((await client.listResources()).resources.map((r) => r.uri).sort()).toEqual(['amr://catalog', 'amr://rules', 'amr://spec-schema']);
    const prompt = await client.getPrompt({ name: 'new_amr', arguments: { name: 'X1' } });
    expect((prompt.messages[0].content as { text: string }).text).toContain('Never fill in a value without telling me');
    expect(client.getInstructions()).toContain('never invent a value silently');
  });

  it('knowledge tools', async () => {
    const [, refs] = await call('list_references');
    expect(refs.map((r: { name: string }) => r.name)).toEqual(['diff-2lidar', 'modelset', 'mq-q3', 'mq-q3-actuator']);
    const [, hits] = await call('search_catalog', { query: 'WHST laser' });
    expect(hits[0].id).toMatch(/::/); // reference modules first
    expect(hits.every((h: { vendor?: string }) => h.vendor === 'WHST')).toBe(true);
    const [, tpl] = await call('get_template', { id: 'mq-q3::laser-Front', filter: 'ip' });
    expect(tpl[0].params.some((p: { path: string }) => p.path === 'if/ETH_1/param/ip')).toBe(true);
    const [, overview] = await call('list_function_slots', { library: 'mq-q3' });
    expect(overview.find((s: { slot: string }) => s.slot === 'safetyAbility/safetySensor').variants).toContain('SAFETY_OBS_LASER');
  });

  it('errors come back as tool errors with a reason', async () => {
    await expect(call('describe_model')).rejects.toThrow(/No model is open/);
    await expect(call('open_model', { model: '/nope.cmodel' })).rejects.toThrow(/not a model in the workspace/);
    await expect(call('apply_spec', { spec: 'modules: 3' })).rejects.toThrow(/amr: a model name is required/);
  });
});

describe('P1 acceptance: fix the two-lidar model through the tools', () => {
  const src = join(process.cwd(), 'fixtures', 'diff-2lidar.cmodel');
  const before = sha(src);

  it('imports, finds the problems, fixes them, undoes and redoes, saves', async () => {
    const [msg, c] = await call('open_model', { model: src, as: 'two-lidar' });
    expect(msg).toContain('imported');
    // chassis.speed: the wheels name their motors (relateMotor), so the drive train is checked (motors grouped apart)
    expect([c.errors, c.warnings]).toEqual([0, 3]);
    const [, findings] = await call('validate');
    expect(findings.map((f: { rule: string }) => f.rule).sort()).toEqual(['chassis.speed', 'lidar.forward', 'lidar.heading']);

    const [, d] = await call('describe_model');
    const obstacle = d.functions.find((f: { variant: string; params: Record<string, string> }) => f.variant === 'SAFETY_OBS_LASER' && f.params.relatedSafetyLaser === 'laser-C200');
    expect(obstacle).toBeDefined();
    const [, edited] = await call('edit_model', {
      ops: [
        { op: 'set', module: 'driver-left', path: 'if/CAN_1/param/nodeId', value: 3 },
        { op: 'pose', module: 'laser-front', yaw: 45 },
        { op: 'setFunction', id: obstacle.id, params: { relatedSafetyLaser: 'laser-front' } },
      ],
    });
    expect([edited.errors, edited.warnings]).toEqual([0, 1]); // chassis.speed is data the fixes do not touch

    // a bad batch changes nothing
    await expect(call('edit_model', { ops: [{ op: 'pose', module: 'laser-front', yaw: 90 }, { op: 'set', module: 'laser-front', path: 'if/ETH_1/param/port', value: 'x' }] })).rejects.toThrow(/operation 2 \(set\).*expects a number/);
    const [, mod] = await call('get_module', { module: 'laser-front', filter: 'locCoordYAW' });
    expect(mod[0]).toMatchObject({ value: 45, from: 'spec' });

    const [u, undone] = await call('undo');
    expect(u).toContain('back to revision');
    expect([undone.errors, undone.warnings]).toEqual([0, 3]); // back to the original: two lidar warnings and chassis.speed
    await call('undo'); // the undo itself was a revision: undoing it returns to the fixed state
    const [, again] = await call('validate');
    expect(again.map((f: { rule: string }) => f.rule)).toEqual(['chassis.speed']);

    const [saved] = await call('save_model', { final: true });
    expect(saved).toContain('final');
    const dir = join(root, 'models', 'two-lidar');
    expect(existsSync(join(dir, 'two-lidar.cmodel'))).toBe(true);
    expect(readFileSync(join(dir, 'report.md'), 'utf8')).toContain('| 22 |');
    const [, hist] = await call('history');
    expect(hist.map((h: { tool: string }) => h.tool)).toEqual(['open_model', 'edit_model', 'undo', 'undo', 'save_model']);
    // the change against the original is exactly the three fixes
    const [, diff] = await call('diff_models', { a: src, b: 'two-lidar' });
    expect(diff.changes.map((c: { module: string; path: string }) => `${c.module}|${c.path}`).sort()).toEqual(['driver-left|if/CAN_1/param/nodeId', 'laser-front|struct/locCoordYAW']);
    expect(diff.functions.length).toBe(1);
    expect(sha(src)).toBe(before); // the user's file was never written
  });
});

describe('P2/P3 acceptance: generate a new AMR from a conversation', () => {
  const spec = `
amr: DEMO-600
base: mq-q3
clear: true
modules:
  - { template: "mq-q3::chassis_diff", name: chassis, params: { "private/chassisAttr/maxSpeed(Idle)": 1500 } }
  - { template: "mq-q3::MainController" }
  - { template: "mq-q3::diffWheel_left", pose: { parent: chassis } }
  - { template: "mq-q3::diffWheel_right", pose: { parent: chassis } }
  - { template: "mq-q3::motor_L" }
  - { template: "mq-q3::motor_R" }
  - { template: "mq-q3::servo_driver_L" }
  - { template: "mq-q3::servo_driver_R" }
  - { template: "mq-q3::laser-Front", pose: { x: 410, y: 0, yaw: 0 }, params: { "if/ETH_1/param/ip": 192.168.1.85 } }
  - { template: "mq-q3::battery" }
  - { template: "modelset::EMCY-FRONT", name: estop-front }
links:
  - [MainController.CAN_2, servo_driver_L.CAN_1]
  - [MainController.CAN_2, servo_driver_R.CAN_1]
  - [servo_driver_L.LINE_1, motor_L.LINE_1]
  - [servo_driver_L.ENCR_1, motor_L.ENCR_1]
  - [servo_driver_R.LINE_1, motor_R.LINE_1]
  - [servo_driver_R.ENCR_1, motor_R.ENCR_1]
  - [MainController.ETH_2, laser-Front.ETH_1]
allocate:
  canNodeIds: [{ bus: MainController.CAN_2, start: 3 }]
functions:
  - { slot: safetyAbility/safetySensor, variant: SAFETY_OBS_LASER, params: { relatedSafetyLaser: laser-Front } }
  - { slot: locationAbility/navi, variant: NAVI_SLAM, params: { relatedLaser: laser-Front } }
  - { slot: safetyAbility/safetyIO, variant: SAFETY_IO_EMC_STOP, params: { relatedEmcBtn: estop-front } }
assumed: [laser-Front.pose.x]
`;

  it('check → apply → review → confirm → final save → export', async () => {
    const [ok, plan] = await call('check_spec', { spec });
    expect(ok).toBe('Spec DEMO-600 compiles');
    expect(plan.errors).toBe(0);
    expect(plan.assumed).toBe(1);
    expect(plan.derived.map((d: { module: string; value: number }) => `${d.module}=${d.value}`)).toEqual(['servo_driver_L=3', 'servo_driver_R=4']);
    expect(readdirSync(join(root, 'models'))).not.toContain('DEMO-600'); // dry run wrote nothing

    const [built, c] = await call('apply_spec', { spec });
    expect(built).toContain('Built DEMO-600');
    expect([c.modules, c.errors]).toEqual([11, 0]);

    await expect(call('save_model', { final: true })).rejects.toThrow(/1 assumed value/);
    const [, review] = await call('review_values', { include_template: false });
    expect(review).toEqual([{ module: 'laser-Front', path: 'struct/locCoordX', value: 410, source: 'assumed' }]);
    await call('confirm_values', { items: ['laser-Front|struct/locCoordX'] });
    // the spec wrote it as laser-Front.pose.x: confirming removes it from the spec's assumed list too
    expect(YAML.parse(readFileSync(join(root, 'models', 'DEMO-600', 'spec.yaml'), 'utf8')).assumed).toEqual([]);
    await call('save_model', { final: true });

    // later edits are recorded in the spec, so re-applying it reproduces them
    await call('edit_model', { ops: [{ op: 'set', module: 'chassis', path: 'private/chassisAttr/maxSpeed(Idle)', value: 1400 }] });
    const stored = YAML.parse(readFileSync(join(root, 'models', 'DEMO-600', 'spec.yaml'), 'utf8'));
    expect(stored.edits).toHaveLength(1);
    const [, again] = await call('apply_spec', { spec: stored });
    expect(again.errors).toBe(0);
    const [, chassis] = await call('get_module', { module: 'chassis', filter: 'maxSpeed(Idle)' });
    expect(chassis[0].value).toBe(1400);

    const out = join(mkdtempSync(join(tmpdir(), 'amr-out-')), 'DEMO-600.cmodel');
    const [exported] = await call('export_model', { path: out });
    expect(exported).toContain(out);
    await expect(call('export_model', { path: out })).rejects.toThrow(/already exists/);
    const [, models] = await call('list_models');
    expect(models.find((m: { name: string }) => m.name === 'DEMO-600')).toMatchObject({ modules: 11, errors: 0, hasSpec: true });
    // and the exported file is a valid model that the other tools read
    const [, v] = await call('validate', { model: out });
    expect(v.filter((f: { level: string }) => f.level === 'error')).toEqual([]);
  });

  it('undo restores where values came from, not only the model', async () => {
    await call('apply_spec', { spec: spec.replace('amr: DEMO-600', 'amr: DEMO-UNDO') });
    await call('confirm_values', { items: ['laser-Front.pose.x'] });
    const [, none] = await call('review_values', { include_template: false });
    expect(none).toEqual([]);
    await call('undo');
    const [, back] = await call('review_values', { include_template: false });
    expect(back).toEqual([{ module: 'laser-Front', path: 'struct/locCoordX', value: 410, source: 'assumed' }]);
  });

  it('edit_model copies a module and renames follow module references', async () => {
    await call('open_model', { model: 'mq-q3', as: 'copy-and-rename' });
    const [, c] = await call('edit_model', { ops: [{ op: 'copy', module: 'laser-Front', name: 'laser-Front2' }, { op: 'rename', module: 'motor_L', to: 'motor_left' }] });
    expect(c.modules).toBe(32);
    const [, wheel] = await call('get_module', { module: 'diffWheel_left', filter: 'relateMotor' });
    expect(wheel[0].value).toBe('motor_left');
    const [, findings] = await call('validate', { level: 'error' });
    expect(findings.map((f: { rule: string }) => f.rule)).toEqual(['net.ip']); // the copied IP clash is reported, not changed
  });

  it('extract_spec starts "like an existing vehicle"', async () => {
    const [, r] = await call('extract_spec', { model: 'mq-q3', reference: 'mq-q3' });
    const s = YAML.parse(r.spec);
    expect(s.modules).toHaveLength(31);
    expect(r.notes).toEqual([]);
  });

  it('estimate_performance returns preview items and ready-to-apply ops', async () => {
    await call('open_model', { model: 'mq-q3', as: 'perf-demo' });
    const [, est] = await call('estimate_performance', { self_weight_kg: 140, load_weight_kg: 500, motor_torque_nm: 2.5 });
    expect(est.missing).toEqual([]);
    expect(est.items.length).toBeGreaterThan(8);
    expect(est.ops.length).toBeGreaterThan(8);
    const [, applied] = await call('edit_model', { ops: est.ops });
    expect(applied.errors).toBe(0);
  });
});

describe('local host on any platform', () => {
  it('the workspace check works with Windows paths (backslashes, drive letters) and POSIX paths', () => {
    const w = path.win32, x = path.posix;
    expect(insideRoot('C:\\data\\AMRStudio', 'C:\\data\\AMRStudio\\models\\a\\a.cmodel', w)).toBe(true);
    expect(insideRoot('C:\\data\\AMRStudio', 'C:\\data\\AMRStudio', w)).toBe(true);
    expect(insideRoot('C:\\data\\AMRStudio', 'C:\\data\\AMRStudio2\\x', w)).toBe(false);
    expect(insideRoot('C:\\data\\AMRStudio', 'D:\\AMRStudio\\x', w)).toBe(false);
    expect(insideRoot('/srv/amr/AMRStudio', '/srv/amr/AMRStudio/models/..x', x)).toBe(true); // a name starting with two dots
    expect(insideRoot('/srv/amr/AMRStudio', '/srv/amr/AMRStudio-old/x', x)).toBe(false);
    expect(insideRoot('/srv/amr/AMRStudio', '/srv/amr', x)).toBe(false);
  });

  it('the local studio survives bad requests and serves only its own folder', async () => {
    const base = mkdtempSync(join(tmpdir(), 'amr-studio-'));
    const web = join(base, 'web');
    mkdirSync(web);
    writeFileSync(join(web, 'index.html'), 'APP');
    mkdirSync(join(base, 'web-secret'));
    writeFileSync(join(base, 'web-secret', 'key.txt'), 'SECRET');
    const ws = new Workspace(new FsStore(mkdtempSync(join(tmpdir(), 'amr-ws2-'))), nodeHost([]));
    await ws.init();
    const studio = await startStudio(ws, web, 4390);
    try {
      expect((await fetch(`${studio.url}%E0%A4%A`)).status).toBe(400); // malformed: answered, not a crash
      expect(await (await fetch(`${studio.url}..%2fweb-secret%2fkey.txt`)).text()).toBe('APP'); // a sibling folder is not served
      expect((await fetch(`${studio.url}api/v1/projects`)).status).toBe(200); // and the server is still up
      const big = await fetch(`${studio.url}api/v1/projects/big`, { method: 'PUT', body: new Uint8Array(21 * 1024 * 1024) });
      expect(big.status).toBe(413);
    } finally {
      await studio.close();
    }
  });
});
