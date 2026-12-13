/**
 * Browser walkthrough against the built app (vite preview + the real Worker API in-process).
 * Run from the repo root:  npm run build && node apps/web/e2e/walkthrough.cjs [screenshot-dir]
 */
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('node:child_process');
const { mkdirSync, existsSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const ROOT = path.resolve(__dirname, '../../..');
const SHOTS = path.resolve(process.argv[2] || path.join(ROOT, 'docs/screenshots'));
const PORT = 4179;
// BASE_URL=<deployed url> runs the same walkthrough against that server instead of a local preview.
const EXTERNAL = process.env.BASE_URL;
const URL_ = EXTERNAL ? EXTERNAL.replace(/\/?$/, '/') : `http://localhost:${PORT}/`;
const FIX = (n) => path.join(ROOT, 'fixtures', n);
const steps = [];
const step = async (name, fn) => {
  await fn();
  steps.push(name);
  console.log(`ok  ${name}`);
};

(async () => {
  mkdirSync(SHOTS, { recursive: true });
  let server = null;
  if (!EXTERNAL) {
    server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: path.join(ROOT, 'apps/web'), stdio: 'pipe', detached: true });
    await new Promise((resolve, reject) => {
      server.stdout.on('data', (d) => String(d).includes('localhost') && resolve());
      server.stderr.on('data', (d) => process.stderr.write(d));
      server.on('exit', (c) => reject(new Error(`preview server exited (${c})`)));
      setTimeout(() => reject(new Error('preview server did not start')), 20000);
    });
  }
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1360, height: 860 }, acceptDownloads: true });
  // the UI starts in Chinese; this walkthrough runs in English and switches to Chinese near the end
  await page.addInitScript(() => { try { if (!localStorage.getItem('amr.lang')) localStorage.setItem('amr.lang', 'en'); } catch { /* fine */ } });
  // a local Worker with AMR_MCP_TOKEN in .dev.vars protects its project storage: the browser holds the token, as after #token=…
  const devVars = path.join(ROOT, 'apps/web/.dev.vars');
  const vars = existsSync(devVars) ? require('node:fs').readFileSync(devVars, 'utf8') : '';
  const apiToken = (/AMR_API_TOKEN=(.*)/.exec(vars) ?? /AMR_MCP_TOKEN=(.*)/.exec(vars))?.[1].trim(); // the API's order
  if (apiToken && !EXTERNAL) await page.addInitScript((t) => { try { localStorage.setItem('amr.token', t); } catch { /* fine */ } }, apiToken);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('dialog', (d) => d.accept(d.defaultValue()));
  const shot = async (n) => {
    const toast = page.locator('.toast');
    if (await toast.count()) await toast.click().catch(() => {});
    await page.screenshot({ path: path.join(SHOTS, `${n}.png`) });
  };
  const tab = (name) => page.locator('[role="tab"]', { hasText: name }).first().click();
  const version = require(path.join(ROOT, 'package.json')).version;
  const counts = async () => (await page.locator('.counts').innerText()).replace(/\s+/g, ' ');
  const field = (p) => page.locator(`.field[data-path="${p}"]`);
  const setField = async (p, v) => {
    const input = field(p).locator('input[type="text"]');
    await input.fill(String(v));
    await input.blur();
  };

  try {
    await step('welcome screen offers a new model and opening a file', async () => {
      await page.goto(URL_);
      await page.getByText('Drop a .cmodel file here').waitFor();
      await page.getByRole('button', { name: 'New model' }).waitFor();
      await shot('01-welcome');
    });
    await step('a file that is not a cmodel is refused with an explanation', async () => {
      await page.getByTestId('file-input').setInputFiles(path.join(ROOT, 'package.json'));
      await page.locator('.toast.error').waitFor();
      assert.match(await page.locator('.toast.error').innerText(), /Not a \.cmodel file/);
    });
    await step('open the two-lidar model: overview with identity, composition and problems', async () => {
      await page.getByTestId('file-input').setInputFiles(FIX('diff-2lidar.cmodel'));
      await page.locator('.bar').waitFor();
      assert.match(await page.locator('.bar').innerText(), /22 modules/);
      assert.match(await counts(), /0 errors 3 warnings/);
      await page.locator('.overview .facts').waitFor();
      assert.ok((await page.locator('.bars li').count()) > 4);
      assert.equal(await page.locator('.overview .findings li').count(), 3);
      await shot('02-overview');
    });
    await step('module tree and search on the Modules screen', async () => {
      await tab('Modules');
      assert.equal(await page.locator('.tree .item').count(), 22);
      await page.getByLabel('Search modules').fill('laser');
      assert.equal(await page.locator('.tree .item').count(), 2);
      await page.getByLabel('Search modules').fill('');
    });
    await step('properties show the lidar parameters; flagged field is marked', async () => {
      await page.locator('.tree .item', { hasText: 'laser-front' }).click();
      await page.locator('.props h2', { hasText: 'laser-front' }).waitFor();
      assert.equal(await field('if/ETH_1/param/ip').locator('input').inputValue(), '192.168.1.88');
      assert.match(await field('struct/locCoordYAW').getAttribute('class'), /bad/);
      await shot('03-modules');
    });
    await step('an invalid value is rejected and the old value kept', async () => {
      await setField('if/ETH_1/param/port', 'abc');
      assert.match(await field('if/ETH_1/param/port').locator('.note').innerText(), /expects a number/);
      assert.equal(await field('if/ETH_1/param/port').locator('input').inputValue(), '8080');
    });
    await step('fix lidar yaw → heading warning clears', async () => {
      await setField('struct/locCoordYAW', 45);
      assert.match(await counts(), /0 errors 2 warnings/);
    });
    await step("give driver-left its own CAN node ID (it shared the controller's: a note, the firmware does not use the controller's)", async () => {
      await page.locator('.tree .item', { hasText: 'driver-left' }).click();
      await page.locator('.props h2', { hasText: 'driver-left' }).waitFor();
      await setField('if/CAN_1/param/nodeId', 3);
      assert.match(await counts(), /0 errors 2 warnings/);
    });
    await step('chassis & drive: outline, idle/full-load pairs, drive trains', async () => {
      await tab('Chassis & drive');
      await page.locator('.chassis .dims').waitFor();
      assert.ok((await page.locator('table.pairs tbody tr').count()) > 5);
      assert.ok((await page.locator('.train').count()) >= 2);
      await page.getByLabel('Length').fill('1000');
      await page.getByLabel('Length').blur();
      await tab('Overview');
      assert.match(await page.locator('.facts').innerText(), /1000 ×/);
      await page.getByRole('button', { name: 'Undo' }).click();
      await tab('Chassis & drive');
      await shot('04-chassis');
    });
    await step('layout: top view draws every module and the lidar fields of view', async () => {
      await tab('Layout');
      await page.locator('.plan svg').waitFor();
      assert.ok((await page.locator('.plan .mod').count()) >= 20);
      assert.ok((await page.locator('.plan .fov-full').count()) >= 2);
      await page.locator('.plan .mod', { has: page.locator('title', { hasText: /^laser-front/ }) }).first().click();
      assert.match(await page.locator('.layout-info').innerText(), /laser-front/);
      await shot('05-layout-top');
    });
    await step('layout: side and front views, and the 3D view renders', async () => {
      await tab('Side');
      assert.ok((await page.locator('.plan .mod').count()) >= 20);
      await shot('06-layout-side');
      await tab('3D');
      await page.locator('[data-testid="scene3d"] canvas').waitFor({ timeout: 20000 });
      await page.waitForTimeout(800);
      await shot('07-layout-3d');
      await tab('Top');
    });
    await step('wiring tab lists buses and their node IDs', async () => {
      await tab('Wiring');
      const can2 = page.locator('.bus', { hasText: 'MainController.CAN_2' });
      await can2.waitFor();
      assert.equal(await can2.locator('tbody tr').count(), 3);
      await shot('08-wiring');
    });
    await step('disconnect and reconnect a port through the form', async () => {
      const can2 = page.locator('.bus', { hasText: 'MainController.CAN_2' });
      await can2.locator('tr', { hasText: 'driver-right' }).getByRole('button', { name: 'Disconnect' }).click();
      assert.equal(await can2.locator('tbody tr').count(), 2);
      await page.getByLabel('From module').selectOption({ label: 'G_MainController' }).catch(async () => page.getByLabel('From module').selectOption({ label: 'MainController' }));
      await page.getByLabel('From port').selectOption({ index: await page.getByLabel('From port').locator('option', { hasText: /^CAN_2 / }).evaluate((o) => o.index) });
      await page.getByLabel('To module').selectOption({ label: 'driver-right' });
      await page.getByLabel('To port').selectOption({ index: 1 });
      await page.getByRole('button', { name: 'Connect', exact: true }).click();
      await page.waitForFunction(() => document.querySelectorAll('.bus').length > 0);
      assert.equal(await page.locator('.bus', { hasText: 'MainController.CAN_2' }).locator('tbody tr').count(), 3);
    });
    await step('interface matrix: filter, edit an IP in place, the clash is reported', async () => {
      await tab('Interface matrix');
      await page.getByLabel('Filter by module or port…').fill('laser-front.ETH');
      assert.equal(await page.locator('table.matrix tbody tr').count(), 1);
      const ip = page.getByLabel('laser-front.ETH_1 ip');
      await ip.fill('192.168.1.89');
      await ip.blur();
      assert.match(await counts(), /errors? /);
      await shot('09-matrix');
      await page.getByRole('button', { name: 'Undo' }).click();
      assert.match(await counts(), /0 errors 2 warnings/);
      await tab('Buses & links');
    });
    await step('functions: rebind the obstacle laser → the lidar warning clears', async () => {
      await tab('Functions');
      const row = page.locator('tr', { has: page.locator('select') }).filter({ has: page.locator('option[value="laser-C200"]:checked') }).first();
      await row.locator('select').selectOption('laser-front');
      assert.match(await counts(), /0 errors 1 warning/);
      await shot('10-functions');
    });
    await step('functions: add an instance from the library and remove it again', async () => {
      const before = await page.locator('.instance').count();
      const slotSel = page.getByLabel('Function', { exact: true });
      const slotValue = await slotSel.locator('option').nth(1).getAttribute('value');
      await slotSel.selectOption(slotValue);
      const variantSel = page.getByLabel('Variant', { exact: true });
      await variantSel.selectOption({ index: 1 });
      await page.getByRole('button', { name: 'Add', exact: true }).click();
      await page.locator('.toast.ok').waitFor();
      const after = await page.locator('.instance').count();
      assert.ok(after >= before, `${after} instances after adding (${before} before)`);
      await page.getByRole('button', { name: 'Undo' }).click();
      assert.equal(await page.locator('.instance').count(), before);
    });
    await step('check & export: no errors, ready to export, with a summary; notes can be shown', async () => {
      await tab('Check & export');
      // left: chassis.speed (this file's motors give 68 mm/s against 2000 mm/s: vendor data, not an edit to make here)
      assert.match(await counts(), /0 errors 1 warning/);
      await page.getByText('No errors: ready to export.').waitFor();
      await page.locator('.chip.info input').check();
      assert.ok((await page.locator('.findings li').count()) > 5);
      assert.ok((await page.locator('.findings .rtitle').count()) > 5);
      await shot('11-check');
    });
    await step('undo brings the warning back, redo clears it again', async () => {
      await page.getByRole('button', { name: 'Undo' }).click();
      assert.match(await counts(), /0 errors 2 warnings/);
      await page.getByRole('button', { name: 'Redo' }).click();
      assert.match(await counts(), /0 errors 1 warning/);
    });
    await step('compare with the original file shows exactly the three edits', async () => {
      await tab('Compare');
      await page.getByTestId('compare-input').setInputFiles(FIX('diff-2lidar.cmodel'));
      await page.locator('.summary').waitFor();
      assert.match(await page.locator('.summary').innerText(), /^3 differences/);
      await shot('12-compare');
    });
    await step('library: filter by category, find a controller product and add it', async () => {
      await tab('Library');
      await page.locator('.catalog .chip', { hasText: 'Main controller' }).click();
      assert.ok((await page.locator('.catalog tbody tr').count()) >= 3);
      await page.getByLabel(/^Search \d+ templates/).fill('R318AT');
      await page.locator('tr', { hasText: 'MCPU-RA-MC-R318AT' }).getByRole('button', { name: 'Add' }).click();
      await page.locator('.props h2').waitFor();
      assert.match(await page.locator('.bar').innerText(), /23 modules/);
      await tab('Library');
      await shot('13-library');
    });
    await step('copy a module (fresh name, values unchanged), then undo', async () => {
      await tab('Modules');
      await page.locator('.tree .item', { hasText: 'laser-front' }).click();
      await page.getByRole('button', { name: 'Copy', exact: true }).click();
      await page.locator('.props h2', { hasText: 'laser-front_2' }).waitFor();
      assert.match(await page.locator('.bar').innerText(), /24 modules/);
      assert.match(await counts(), /[1-9]\d* errors?/); // the copied IP clashes and is reported, not changed
      await page.getByRole('button', { name: 'Undo' }).click();
      assert.match(await page.locator('.bar').innerText(), /23 modules/);
    });
    const exported = path.join(SHOTS, 'exported.cmodel');
    await step('export downloads a cmodel that the CLI accepts with 0 errors', async () => {
      const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('.bar').getByRole('button', { name: 'Export .cmodel' }).click()]);
      await dl.saveAs(exported);
      assert.ok(existsSync(exported));
      const out = execFileSync('npx', ['tsx', 'packages/cli/src/main.ts', 'check', exported, '--level', 'error'], { cwd: ROOT }).toString();
      assert.match(out, /0 error\(s\)/);
      const info = execFileSync('npx', ['tsx', 'packages/cli/src/main.ts', 'info', exported], { cwd: ROOT }).toString();
      assert.match(info, /23 modules/);
    });
    await step('server reports its version', async () => {
      const v = await page.evaluate(() => fetch('/api/v1/system/version').then((r) => r.json()));
      assert.equal(v.version, version);
    });
    await step('save to server, close, reopen from the saved list', async () => {
      await page.locator('.bar').getByRole('button', { name: 'Save to server' }).click();
      await page.locator('.toast.ok').waitFor();
      await page.getByRole('button', { name: 'Close' }).click();
      await page.locator('.saved').waitFor();
      await page.locator('.saved li', { hasText: '23 modules' }).locator('button.link').first().click();
      await page.locator('.bar').waitFor();
      assert.match(await page.locator('.bar').innerText(), /23 modules/);
      assert.match(await counts(), /0 errors 1 warning/);
    });
    await step('new model from scratch: chassis, wheel set, controller, navigation', async () => {
      await page.getByRole('button', { name: 'Close' }).click();
      await page.getByRole('button', { name: 'New model' }).click();
      await page.getByLabel('Model name').fill('NEW-STEER');
      await page.getByLabel('Vendor').fill('ACME');
      await page.getByLabel('Chassis', { exact: true }).selectOption('steerChassis-Common');
      await page.getByLabel('Wheel set').selectOption('DIFF_STEER_WHEELS_DOUBL(双差速舵轮)');
      await page.getByLabel('Main controller').selectOption('MCPU-RA-MC-R318AT');
      await page.getByLabel('Navigation').selectOption('NAVI_SLAM');
      await shot('14-new-model');
      await page.getByRole('button', { name: 'Create model' }).click();
      await page.locator('.overview').waitFor();
      assert.match(await page.locator('.bar').innerText(), /NEW-STEER/);
      assert.match(await page.locator('.bar').innerText(), /14 modules/);
      assert.equal(await page.locator('.facts').getByLabel('Vendor').inputValue(), 'ACME');
      // what is still to do (drives not wired to the controller) is listed, not filled in
      assert.ok((await page.locator('.overview .findings li').count()) > 0);
      await shot('15-new-model-overview');
    });
    await step('a production model with 41 modules opens and is error-free', async () => {
      await page.getByRole('button', { name: 'Close' }).click();
      await page.getByTestId('file-input').setInputFiles(FIX('mq-q3-actuator.cmodel'));
      await page.locator('.bar').waitFor();
      assert.match(await page.locator('.bar').innerText(), /41 modules/);
      assert.match(await counts(), /0 errors/);
    });
    await step('中文: every screen switches to Chinese (screenshots of each)', async () => {
      await page.getByRole('button', { name: '中文' }).click();
      await page.getByRole('tab', { name: /概览/ }).waitFor();
      const zh = [['概览', 'zh-01-overview'], ['底盘与动力', 'zh-02-chassis'], ['装备工坊', 'zh-03-modules'], ['布局', 'zh-04-layout'], ['接线', 'zh-05-wiring'], ['功能映射', 'zh-06-functions'], ['校验与导出', 'zh-07-check'], ['模块库', 'zh-08-library']];
      for (const [name, file] of zh) {
        await page.getByRole('tab', { name: new RegExp(name) }).click();
        if (name === '装备工坊') await page.locator('.tree .item', { hasText: 'lifter' }).click();
        await page.waitForTimeout(150);
        await shot(file);
      }
      assert.match(await page.locator('.bar').innerText(), /41 个模块/);
    });
    await step('中文: checks, edit errors and file errors are in Chinese too', async () => {
      await page.getByRole('tab', { name: /校验与导出/ }).click();
      await page.locator('.chip.info input').check();
      const text = await page.locator('.findings').innerText();
      assert.match(text, /[一-鿿]/);
      assert.doesNotMatch(text, /\b(is|are|not|has|the)\b/, 'an English sentence is left in the Chinese check list');
      await page.getByRole('tab', { name: /装备工坊/ }).click();
      await page.locator('.tree .item', { hasText: 'laser-Front' }).click();
      const port = page.locator('.field[data-path="if/ETH_1/param/port"] input');
      await port.fill('abc'); await port.blur();
      assert.match(await page.locator('.field[data-path="if/ETH_1/param/port"] .note').innerText(), /需要填写数字/);
      await page.getByRole('button', { name: '关闭' }).click();
      await page.getByTestId('file-input').setInputFiles(path.join(ROOT, 'package.json'));
      await page.locator('.toast.error').waitFor();
      assert.match(await page.locator('.toast.error').innerText(), /不是 \.cmodel 文件/);
      await page.getByTestId('file-input').setInputFiles(FIX('mq-q3-actuator.cmodel'));
      await page.locator('.bar').waitFor();
    });
    await step('layout labels never overlap, even on the 41-module model', async () => {
      await page.getByRole('tab', { name: /布局/ }).click();
      await page.locator('.plan svg').waitFor();
      const overlaps = await page.evaluate(() => {
        const boxes = [...document.querySelectorAll('.plan text')].map((t) => t.getBoundingClientRect());
        let n = 0;
        for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i], b = boxes[j];
          if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1) n++;
        }
        return { n, labels: boxes.length };
      });
      assert.equal(overlaps.n, 0, `${overlaps.n} overlapping labels`);
      assert.ok(overlaps.labels >= 15, `only ${overlaps.labels} labels placed`);
      await shot('zh-04-layout');
    });
    await step('dark theme', async () => {
      await page.getByRole('tab', { name: /布局/ }).click();
      await page.getByLabel('配色主题').selectOption('dark');
      assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
      await shot('zh-09-layout-dark');
      await page.getByLabel('配色主题').selectOption('system');
    });
    await step('narrow screen layout has no horizontal overflow', async () => {
      await page.setViewportSize({ width: 390, height: 800 });
      await page.getByRole('tab', { name: /概览/ }).click();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert.ok(overflow <= 1, `page overflows by ${overflow}px`);
      await shot('zh-10-narrow');
    });
    await step('no console or page errors during the walkthrough', async () => {
      assert.deepEqual(errors, []);
    });
    console.log(`\n${steps.length} steps passed`);
  } catch (err) {
    await shot('failure').catch(() => {});
    console.error(`\nFAILED after ${steps.length} steps: ${err.message}`);
    if (errors.length) console.error('browser errors:', errors);
    process.exitCode = 1;
  } finally {
    await browser.close();
    // the preview server starts workerd as a child: stop the whole process group
    if (server) { try { process.kill(-server.pid, 'SIGTERM'); } catch { server.kill(); } }
  }
})();
