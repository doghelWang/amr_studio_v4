// From proto/*.proto (the single source of truth) generate:
//  - packages/core/src/proto/generated/*.js : static encoders/decoders (no run-time code generation, so they also run
//    on Cloudflare Workers, which forbid new Function/eval)
//  - packages/core/src/proto/schema.json    : the reflected schema (kept for tools that inspect field definitions)
import protobuf from 'protobufjs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const files = { comp: 'controller_model_comp_desc', func: 'controller_model_abi_desc', abi: 'controller_model_abi_set' };
const out = {};
const source = {};
mkdirSync('packages/core/src/proto/generated', { recursive: true });
for (const [k, f] of Object.entries(files)) {
  source[`${f}.proto`] = createHash('sha256').update(readFileSync(`proto/${f}.proto`)).digest('hex');
  out[k] = protobuf.parse(readFileSync(`proto/${f}.proto`, 'utf8'), { keepCase: true }).root.toJSON();
  execFileSync('npx', ['pbjs', '-t', 'static-module', '-w', 'es6', '--keep-case', '--force-long', '--no-delimited', '--no-verify', '--no-comments', '--root', `amr_${k}`,
    '-o', `packages/core/src/proto/generated/${k}.js`, `proto/${f}.proto`], { stdio: 'inherit' });
  // ESM in Node needs the file extension
  const p = `packages/core/src/proto/generated/${k}.js`;
  // Node's ESM loader cannot see named exports through protobufjs's CommonJS entry: use the default import,
  // which Node, esbuild, Vite and workerd all resolve to the same object.
  writeFileSync(p, readFileSync(p, 'utf8').replace('import * as $protobuf from "protobufjs/minimal";', 'import $protobuf from "protobufjs/minimal.js";'));
  writeFileSync(`packages/core/src/proto/generated/${k}.d.ts`, `/* generated: static protobuf code for proto/${f}.proto */\n// eslint-disable-next-line @typescript-eslint/no-explicit-any\nexport const ${Object.keys(out[k].nested)[0]}: any;\n`);
}
writeFileSync('packages/core/src/proto/schema.json', JSON.stringify(out));
// which proto files the generated code was built from (tests/repo checks it is current)
writeFileSync('packages/core/src/proto/generated/source.json', JSON.stringify(source, null, 1) + '\n');
console.log('static codecs and schema.json written');
