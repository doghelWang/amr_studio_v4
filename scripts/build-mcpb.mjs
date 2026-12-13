// Builds dist/amr-studio.mcpb: the MCP server bundled into one file, the web UI, the reference models, a manifest.
//   node scripts/build-mcpb.mjs [--no-references]
import { build } from 'esbuild';
import { execFileSync, execSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const out = join(root, 'dist/mcpb');
const version = JSON.parse(readFileSync('packages/mcp/package.json', 'utf8')).version;
const withRefs = !process.argv.includes('--no-references');

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'server'), { recursive: true });

execSync('npm run gen && npm -w @amr/web run build', { stdio: 'inherit' });

await build({
  entryPoints: ['packages/mcp/src/main.ts'],
  outfile: join(out, 'server/index.mjs'),
  bundle: true, platform: 'node', format: 'esm', target: 'node20',
  // some bundled CommonJS dependencies call require()
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
  legalComments: 'none', logLevel: 'warning',
});

// the Cloudflare plugin's output folder is versioned (v0, v1, …): take whichever this build wrote
const outputs = join(root, 'apps/web/.cloudflare/output');
const web = existsSync(outputs) ? readdirSync(outputs).map((v) => join(outputs, v, 'workers/default/assets')).filter((d) => existsSync(join(d, 'index.html'))).sort((a, b) => statSync(join(b, 'index.html')).mtimeMs - statSync(join(a, 'index.html')).mtimeMs)[0] : undefined;
if (!web) throw new Error('web build missing: no apps/web/.cloudflare/output/*/workers/default/assets');
cpSync(web, join(out, 'server/web'), { recursive: true });

const refs = withRefs ? readdirSync('fixtures').filter((f) => f.endsWith('.cmodel') && f !== 'default-template.cmodel') : [];
if (refs.length) {
  mkdirSync(join(out, 'server/references'), { recursive: true });
  for (const f of refs) cpSync(join('fixtures', f), join(out, 'server/references', f));
}
if (existsSync('packaging/icon.png')) cpSync('packaging/icon.png', join(out, 'icon.png'));

const tools = [
  ['list_models', 'Models in the workspace'], ['open_model', 'Open or import a .cmodel'], ['new_model', 'Create an empty model from blank or a reference'],
  ['save_model', 'Save with a report; final save requires confirmed values'], ['export_model', 'Copy a model out of the workspace'], ['undo', 'Back to the previous revision'],
  ['history', 'Revisions of a model'], ['list_references', 'Vendor models used as module library'], ['add_reference', 'Add a vendor model as reference'],
  ['search_catalog', 'Find module templates'], ['get_template', 'Ports and parameters of a template'], ['list_function_slots', 'Function variants from the capability library'],
  ['check_spec', 'Dry-run a spec'], ['apply_spec', 'Build a model from a spec'], ['extract_spec', 'Describe a model as a spec'],
  ['edit_model', 'Batch edits, all or nothing'], ['confirm_values', 'Record values the user confirmed'], ['describe_model', 'Overview of a model'],
  ['get_module', 'Parameters of one module'], ['find_params', 'Search parameters'], ['validate', 'Check a model'], ['review_values', 'Values to confirm'],
  ['diff_models', 'Semantic diff of two models'], ['estimate_performance', 'Estimate chassis speeds and accelerations from mass and drive train'], ['open_in_studio', 'Open a model in the local AMR Studio web UI'],
].map(([name, description]) => ({ name, description }));

const manifest = {
  manifest_version: '0.3',
  name: 'amr-studio',
  display_name: 'AMR Studio',
  version,
  description: 'Build, inspect and check AGV/AMR model files (.cmodel) with Claude.',
  long_description: 'Generates .cmodel files from a conversation through a declarative AMR spec, using vendor models as the module library. Every change is a revision in the workspace; values Claude proposes are tracked until you confirm them. Runs locally; files outside the workspace are only read.',
  author: { name: 'Wang' },
  repository: { type: 'git', url: 'https://github.com/doghelWang/amr_studio_v4' },
  ...(existsSync(join(out, 'icon.png')) ? { icon: 'icon.png' } : {}),
  server: {
    type: 'node',
    entry_point: 'server/index.mjs',
    mcp_config: { command: 'node', args: ['${__dirname}/server/index.mjs', '--workspace', '${user_config.workspace}'], env: {} },
  },
  user_config: {
    workspace: { type: 'directory', title: 'Workspace folder', description: 'Where models, revisions and reference models are kept (default ~/AMRStudio).', required: false, default: '${HOME}/AMRStudio' },
  },
  tools,
  prompts: [{ name: 'new_amr', description: 'Interview checklist for a new AMR', arguments: ['name', 'like'], text: 'Interview for a new AMR model' }],
  keywords: ['amr', 'agv', 'cmodel', 'robot'],
  license: 'UNLICENSED',
  compatibility: { platforms: ['darwin', 'win32'], runtimes: { node: '>=20.0.0' } },
};
writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest, null, 2));
// paths as arguments, not a shell string: a checkout path with spaces works too
const win = process.platform === 'win32';
const npx = win ? 'npx.cmd' : 'npx';
const arg = (a) => (win ? `"${a}"` : a); // Windows runs .cmd through a shell, which does not quote arguments itself
execFileSync(npx, ['--yes', '@anthropic-ai/mcpb@2.1.2', 'validate', arg(join(out, 'manifest.json'))], { stdio: 'inherit', shell: win });
execFileSync(npx, ['--yes', '@anthropic-ai/mcpb@2.1.2', 'pack', arg(out), arg(join(root, 'dist/amr-studio.mcpb'))], { stdio: 'inherit', shell: win });
console.log(`dist/amr-studio.mcpb (version ${version}, ${refs.length} reference model(s))`);
