// End-to-end check of the packed bundle: start it as Claude Desktop does (node <bundle>/server/index.mjs --workspace <dir>)
// over stdio, run a short conversation's worth of tool calls, open the result in the studio viewer with a real browser.
//   node packages/mcp/test/bundle-e2e.mjs <unpacked-bundle-dir> <workspace-dir> <screenshot-dir>
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // the pre-installed browser package
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const [bundle, workspace, shots] = process.argv.slice(2);
mkdirSync(shots, { recursive: true });
const transport = new StdioClientTransport({ command: 'node', args: [join(bundle, 'server/index.mjs'), '--workspace', workspace], stderr: 'pipe' });
let stderr = '';
transport.stderr?.on('data', (d) => (stderr += d));
const client = new Client({ name: 'bundle-e2e', version: '1' });
await client.connect(transport);
const call = async (name, args = {}) => {
  const r = await client.callTool({ name, arguments: args });
  const t = r.content[0].text;
  if (r.isError) throw new Error(`${name}: ${t}`);
  const i = t.indexOf('\n');
  return [i < 0 ? t : t.slice(0, i), i < 0 ? undefined : JSON.parse(t.slice(i + 1))];
};
const step = (s) => console.log('ok ', s);

const tools = (await client.listTools()).tools.map((t) => t.name);
assert.equal(tools.length, 24); step(`24 tools listed; server says: ${stderr.trim()}`);
const [, refs] = await call('list_references');
assert.equal(refs.length, 5); step('5 bundled reference models');
const [, built] = await call('apply_spec', { spec: {
  amr: 'BUNDLE-DEMO', base: 'mq-q3', clear: true,
  modules: [
    { template: 'mq-q3::chassis_diff', name: 'chassis' }, { template: 'mq-q3::MainController' },
    { template: 'mq-q3::servo_driver_L' }, { template: 'mq-q3::motor_L' }, { template: 'mq-q3::laser-Front', pose: { x: 410, y: 0, yaw: 0 } },
  ],
  links: [['MainController.CAN_2', 'servo_driver_L.CAN_1'], ['servo_driver_L.LINE_1', 'motor_L.LINE_1'], ['servo_driver_L.ENCR_1', 'motor_L.ENCR_1'], ['MainController.ETH_2', 'laser-Front.ETH_1']],
  allocate: { canNodeIds: [{ bus: 'MainController.CAN_2', start: 2 }] },
  functions: [{ slot: 'safetyAbility/safetySensor', variant: 'SAFETY_OBS_LASER', params: { relatedSafetyLaser: 'laser-Front' } }],
} });
assert.equal(built.errors, 0); step(`apply_spec built ${built.modules} modules, 0 errors`);
await call('save_model', { final: true }); step('final save');
const [url] = await call('open_in_studio');
const address = url.replace(/^Open /, '');
step(`studio at ${address}`);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1360, height: 860 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(address);
await page.locator('.bar').waitFor({ timeout: 15000 });
// the studio opens in Chinese by default, on the overview
assert.match(await page.locator('.bar').innerText(), /BUNDLE-DEMO[\s\S]*5 个模块/);
await page.locator('[role="tab"]', { hasText: '装备工坊' }).click();
await page.locator('.tree .item', { hasText: 'laser-Front' }).click();
await page.locator('.props h2', { hasText: 'laser-Front' }).waitFor();
await page.screenshot({ path: join(shots, 'studio-bundle-demo.png') });
step('model opened in the studio web UI');
// an edit saved in the studio becomes a revision the MCP tools see
const field = page.locator('.field[data-path="struct/locCoordX"] input');
await field.fill('420'); await field.blur();
await page.getByRole('button', { name: '保存到服务器' }).click();
await page.locator('.toast.ok').waitFor();
const [, hist] = await call('history');
assert.equal(hist.at(-1).tool, 'studio');
const [, mod] = await call('get_module', { module: 'laser-Front', filter: 'locCoordX' });
assert.equal(mod[0].value, 420);
step('studio save is a new revision, visible to the tools');
assert.deepEqual(errors, []);
await browser.close();
await client.close();
console.log('\nbundle e2e passed');
