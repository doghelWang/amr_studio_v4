// From proto/*.proto (the single source of truth) generate:
//  - packages/core/src/proto/generated/*.js : static encoders/decoders (no run-time code generation, so they also run
//    on Cloudflare Workers, which forbid new Function/eval)
//  - packages/core/src/proto/schema.json    : the reflected schema (kept for tools that inspect field definitions)
import protobuf from 'protobufjs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

/**
 * protobufjs drops fields that are not in the .proto. Newer vendor tools write fields our proto does not have
 * (robots 10001/10003: Message_ComboAttr #12/#13 in FuncDesc, #12 in AbiSet), so a re-encoded file would lose them.
 * Patch the generated code: decode keeps every unknown field's raw bytes (tag included) in `message.$unknown`,
 * encode writes them back after the known fields. The proto stays the vendor's; nothing is named or guessed.
 */
function keepUnknownFields(code, file) {
  const count = (re) => (code.match(re) || []).length;
  const loops = count(/let tag = reader\.uint32\(\);/g);
  const skips = count(/default:\n\s*reader\.skipType\(tag & 7, long\);\n\s*break;/g);
  const encoders = count(/\n            return writer;\n        };/g);
  if (!loops || loops !== skips || loops !== encoders) throw new Error(`${file}: generated code changed shape (loops ${loops}, skips ${skips}, encoders ${encoders}); update keepUnknownFields`);
  code = code.replace(/let tag = reader\.uint32\(\);/g, 'const $at = reader.pos;\n                let tag = reader.uint32();');
  code = code.replace(/default:\n(\s*)reader\.skipType\(tag & 7, long\);\n(\s*)break;/g,
    'default:\n$1reader.skipType(tag & 7, long);\n$1(message.$unknown || (message.$unknown = [])).push(Uint8Array.prototype.slice.call(reader.buf, $at, reader.pos));\n$2break;');
  code = code.replace(/\n            return writer;\n        };/g,
    '\n            if (message.$unknown != null)\n                for (let i = 0; i < message.$unknown.length; ++i)\n                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);\n            return writer;\n        };');
  code = code.replace('const $root =', '/** copies kept unknown-field bytes into the output as they are */\nconst $writeRaw = (val, buf, pos) => { for (let i = 0; i < val.length; ++i) buf[pos + i] = val[i]; };\n\nconst $root =');
  if (!code.includes('const $writeRaw')) throw new Error(`${file}: could not place $writeRaw`);
  return code;
}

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
  let code = readFileSync(p, 'utf8').replace('import * as $protobuf from "protobufjs/minimal";', 'import $protobuf from "protobufjs/minimal.js";');
  code = keepUnknownFields(code, p);
  writeFileSync(p, code);
  writeFileSync(`packages/core/src/proto/generated/${k}.d.ts`, `/* generated: static protobuf code for proto/${f}.proto */\n// eslint-disable-next-line @typescript-eslint/no-explicit-any\nexport const ${Object.keys(out[k].nested)[0]}: any;\n`);
}
writeFileSync('packages/core/src/proto/schema.json', JSON.stringify(out));
// which proto files the generated code was built from (tests/repo checks it is current)
writeFileSync('packages/core/src/proto/generated/source.json', JSON.stringify(source, null, 1) + '\n');
console.log('static codecs and schema.json written');
