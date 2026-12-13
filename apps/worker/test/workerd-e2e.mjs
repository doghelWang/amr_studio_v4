// Remote MCP inside the real Workers runtime: build, start `vite preview` (Worker in workerd, local KV), then talk MCP
// over HTTP with the SDK client and open the result in the web UI with Chromium.
//   node apps/worker/test/workerd-e2e.mjs [screenshot-dir]      (needs apps/web/.dev.vars with AMR_MCP_TOKEN)
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(import.meta.dirname, '../../..');
const shots = resolve(process.argv[2] ?? join(ROOT, 'docs/screenshots/mcp'));
mkdirSync(shots, { recursive: true });
const token = /AMR_MCP_TOKEN=(.*)/.exec(readFileSync(join(ROOT, 'apps/web/.dev.vars'), 'utf8'))[1].trim();
const PORT = 4291, base = `http://localhost:${PORT}`;
const step = (s) => console.log('ok ', s);

// start from an empty local KV (the Cloudflare plugin persists local state between runs)
rmSync(join(ROOT, 'apps/web/.cloudflare/state'), { recursive: true, force: true });
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: join(ROOT, 'apps/web'), stdio: 'pipe', detached: true });
let log = '';
server.stdout.on('data', (d) => (log += d));
server.stderr.on('data', (d) => (log += d));
const stop = () => { try { process.kill(-server.pid, 'SIGTERM'); } catch { /* gone */ } };
let browser; // closed in finally
try {
  for (let i = 0; i < 60 && !log.includes('localhost'); i++) await new Promise((r) => setTimeout(r, 500));
  assert.ok(log.includes('localhost'), `preview did not start:\n${log}`);
  step('Worker running in workerd (vite preview)');

  // with remote MCP on, the project storage needs the token too (models saved over MCP land there)
  const body = readFileSync(join(ROOT, 'fixtures/mq-q3.cmodel'));
  assert.equal((await fetch(`${base}/api/v1/projects/mq-q3`, { method: 'PUT', body })).status, 401);
  assert.equal((await fetch(`${base}/api/v1/projects`)).status, 401);
  assert.equal((await fetch(`${base}/api/v1/projects/x`, { method: 'DELETE', headers: { authorization: 'Bearer wrong' } })).status, 401);
  assert.equal((await fetch(`${base}/api/v1/system/version`)).status, 200);
  const put = await fetch(`${base}/api/v1/projects/mq-q3`, { method: 'PUT', body, headers: { authorization: `Bearer ${token}` } });
  assert.equal(put.status, 200);
  assert.equal((await fetch(`${base}/mcp`, { method: 'POST', body: '{}' })).status, 401);
  assert.equal((await fetch(`${base}/mcp/%E0%A4%A`, { method: 'POST', body: '{}' })).status, 401); // malformed: refused, not a 500
  step('project API and /mcp refuse requests without the token; with it the vendor model uploads');

  const client = new Client({ name: 'workerd-e2e', version: '1' });
  await client.connect(new StreamableHTTPClientTransport(new URL(`${base}/mcp`), { requestInit: { headers: { authorization: `Bearer ${token}` } } }));
  const call = async (name, args = {}) => {
    const r = await client.callTool({ name, arguments: args });
    const t = r.content[0].text;
    if (r.isError) throw new Error(`${name}: ${t}`);
    const i = t.indexOf('\n');
    return [i < 0 ? t : t.slice(0, i), i < 0 ? undefined : JSON.parse(t.slice(i + 1))];
  };
  assert.equal((await client.listTools()).tools.length, 25);
  await call('add_reference', { path: 'mq-q3' });
  const [, built] = await call('apply_spec', { spec: {
    amr: 'WORKERD-DEMO', base: 'mq-q3', clear: true,
    modules: [
      { template: 'mq-q3::chassis_diff', name: 'chassis' }, { template: 'mq-q3::MainController' }, { template: 'mq-q3::servo_driver_L' },
      { template: 'mq-q3::motor_L' }, { template: 'mq-q3::laser-Front', pose: { x: 410, y: 0, yaw: 0 } },
    ],
    links: [['MainController.CAN_2', 'servo_driver_L.CAN_1'], ['servo_driver_L.LINE_1', 'motor_L.LINE_1'], ['servo_driver_L.ENCR_1', 'motor_L.ENCR_1'], ['MainController.ETH_2', 'laser-Front.ETH_1']],
    allocate: { canNodeIds: [{ bus: 'MainController.CAN_2', start: 2 }] },
    functions: [{ slot: 'safetyAbility/safetySensor', variant: 'SAFETY_OBS_LASER', params: { relatedSafetyLaser: 'laser-Front' } }],
  } });
  assert.equal(built.errors, 0);
  const [title] = await call('describe_model');
  assert.match(title, /WORKERD-DEMO.*cloudflare-worker/);
  const [, golden] = await call('extract_spec', { model: 'mq-q3', reference: 'mq-q3' });
  assert.deepEqual(golden.notes, []);
  step(`25 tools; spec built in workerd (${built.modules} modules, 0 errors); extraction works`);
  const [open] = await call('open_in_studio');
  const address = open.replace(/^Open /, '');
  assert.equal(address, `${base}/?model=WORKERD-DEMO`);
  await client.close();

  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1360, height: 860 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  // the token is handed over once in the link's fragment, then kept by the browser
  await page.goto(`${address}#token=${encodeURIComponent(token)}`);
  await page.locator('.bar').waitFor({ timeout: 15000 });
  assert.equal(new URL(page.url()).hash, '', 'the token is removed from the address bar');
  // the studio opens in Chinese by default
  assert.match(await page.locator('.bar').innerText(), /WORKERD-DEMO[\s\S]*5 个模块/);
  await page.locator('[role="tab"]', { hasText: '接线' }).click();
  await page.locator('.bus', { hasText: 'MainController.CAN_2' }).waitFor();
  await page.screenshot({ path: join(shots, 'workerd-remote-demo.png') });
  assert.deepEqual(errors, []);
  step('model generated over remote MCP opens in the web UI served by the same Worker');
  const bad = log.split('\n').filter((l) => /EvalError|Code generation|Uncaught/i.test(l));
  assert.deepEqual(bad, []);
  step('no runtime errors in the Worker log');
  console.log('\nworkerd e2e passed');
} catch (err) {
  console.error('FAILED:', err.message, '\n--- worker log ---\n', log.split('\n').slice(-30).join('\n'));
  process.exitCode = 1;
} finally {
  // an open browser keeps the process alive after a failure
  await browser?.close().catch(() => {});
  stop();
}
