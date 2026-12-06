/**
 * Repository rules that used to be prose (v4 CLAUDE.md, AGENTS.md, CONSTRAINTS.md, ENGINEERING_CONSTRAINTS.md),
 * now checked. Each test names the rule it replaces. Run: npm run lint (or npm test).
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { compileSpec, extractSpec, loadCatalog, mainTypeOf, MESSAGES, modules, nameOf, openCmodel, RULES, subTypeOf, validate } from '../../packages/core/src/index';

const sha = (b: Buffer | string) => createHash('sha256').update(b).digest('hex');
const tracked = (...globs: string[]) => execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '--', ...globs], { encoding: 'utf8' }).split('\n').filter(Boolean);
const FIXTURES = readdirSync('fixtures').filter((f) => f.endsWith('.cmodel'));
const fixture = (f: string) => openCmodel(new Uint8Array(readFileSync(`fixtures/${f}`)), f);
/** TypeScript sources we write (generated code excluded). */
const SOURCES = tracked('packages/*/src/**', 'apps/*/src/**').filter((f) => /\.(ts|tsx|mjs)$/.test(f) && !f.includes('/generated/'));
/** Code with comments removed, line numbers kept. */
const code = (f: string) => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

describe('PROTO_FIRST: the proto files are the only schema, and nobody edits them', () => {
  it('proto/*.proto match the recorded hashes (a protocol change is a deliberate SHA256SUMS update)', () => {
    const recorded = Object.fromEntries(readFileSync('proto/SHA256SUMS', 'utf8').trim().split('\n').map((l) => l.split(/\s+/).reverse()));
    const files = readdirSync('proto').filter((f) => f.endsWith('.proto'));
    expect(files.sort()).toEqual(Object.keys(recorded).sort());
    for (const f of files) expect(sha(readFileSync(`proto/${f}`)), f).toBe(recorded[f]);
  });

  it('the generated codec was built from the current proto files (run `npm run gen` after a proto change)', () => {
    const built = JSON.parse(readFileSync('packages/core/src/proto/generated/source.json', 'utf8')) as Record<string, string>;
    for (const [f, h] of Object.entries(built)) expect(sha(readFileSync(`proto/${f}`)), f).toBe(h);
  });

  it('no second schema: .proto files exist only in proto/', () => {
    expect(tracked('*.proto').filter((f) => !f.startsWith('proto/'))).toEqual([]);
  });
});

describe('NO_HARDCODE: logic does not name particular modules or product sub-types', () => {
  // Built from the data, so it grows with the fixtures and the catalog. Main types (battery, mainCPU, ...) are the
  // protocol's fixed categories and may be named.
  const mainTypes = new Set<string>();
  const banned = new Set<string>();
  for (const f of FIXTURES) for (const m of modules(fixture(f))) { mainTypes.add(mainTypeOf(m.comp)); banned.add(nameOf(m.comp)); banned.add(subTypeOf(m.comp)); }
  for (const t of mainTypes) banned.delete(t);
  banned.delete('');

  it('no string literal in source code equals a module name or sub-type key (mark a deliberate one with `lint-allow: literal`)', () => {
    const hits: string[] = [];
    for (const f of SOURCES) code(f).split('\n').forEach((line, i) => {
      if (/lint-allow: literal/.test(readFileSync(f, 'utf8').split('\n')[i])) return;
      for (const m of line.matchAll(/(['"`])([^'"`\n]{2,60})\1/g)) if (banned.has(m[2])) hits.push(`${f}:${i + 1} "${m[2]}"`);
    });
    expect(hits).toEqual([]);
  });

  it('types are never inferred from module names (no substring tests on nameOf())', () => {
    const hits: string[] = [];
    const re = /nameOf\([^)]*\)\s*\.\s*(includes|startsWith|endsWith|match|search|toLowerCase|toUpperCase)\b|\.test\(\s*nameOf\(/;
    for (const f of SOURCES) code(f).split('\n').forEach((line, i) => { if (re.test(line)) hits.push(`${f}:${i + 1}`); });
    expect(hits).toEqual([]);
  });
});

describe('one walker: the parameter tree is traversed only in model/view.ts (and written in model/edit.ts)', () => {
  // Recurring failure in the ablation runs: new code re-implemented the walk over private/interface/struct
  // parameters and COMBOX groups instead of using rows() (live parameters) or allRows() (every option).
  it('no other source touches the raw parameter containers', () => {
    const RAW = /\b(array_cmob_ele|type_groups|private_attrs|array_base_ele|interface_params_array|segmented_limits_params)\b/;
    const allowed = new Set(['packages/core/src/model/view.ts', 'packages/core/src/model/edit.ts', 'packages/core/src/proto/types.ts', 'packages/core/src/proto/index.ts']);
    const hits: string[] = [];
    for (const f of SOURCES.filter((x) => !allowed.has(x))) code(f).split('\n').forEach((line, i) => { if (RAW.test(line)) hits.push(`${f}:${i + 1} (use rows()/allRows() from model/view.ts)`); });
    expect(hits).toEqual([]);
  });
});

describe('the web UI speaks Chinese and English: all text goes through t()', () => {
  const UI = tracked('apps/web/src/**').filter((f) => f.endsWith('.tsx'));
  const LETTERS = /[A-Za-z\u4e00-\u9fff]/;

  it('no literal text in JSX, in user-facing attributes or in messages', () => {
    const hits: string[] = [];
    for (const f of UI) code(f).split('\n').forEach((line, i) => {
      for (const m of line.matchAll(/(?<![=-])>([^<>{}]+)</g)) if (LETTERS.test(m[1]) && !/=>|&&|\|\||[()=;]/.test(m[1])) hits.push(`${f}:${i + 1} text "${m[1].trim()}"`);
      for (const m of line.matchAll(/\b(placeholder|title|aria-label|alt|label)="([^"]*)"/g)) if (LETTERS.test(m[2])) hits.push(`${f}:${i + 1} ${m[1]}="${m[2]}"`);
      for (const m of line.matchAll(/\b(notify\(\s*'(?:ok|error)'\s*,|confirm\(|prompt\(|alert\()\s*(['"`])([^'"`]*)\2/g)) if (LETTERS.test(m[3].replace(/\$\{[^}]*\}/g, ''))) hits.push(`${f}:${i + 1} message "${m[3]}"`);
    });
    expect(hits).toEqual([]);
  });

  it('every core message has a Chinese template with the same placeholders', async () => {
    const { MSG_ZH } = await import('../../apps/web/src/messages-zh');
    const names = (t: string) => [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
    const wrong = (Object.keys(MESSAGES) as (keyof typeof MESSAGES)[]).filter((k) => !MSG_ZH[k] || names(MSG_ZH[k]) !== names(MESSAGES[k]));
    expect(wrong).toEqual([]);
  });

  it('errors and findings reach the screen translated (no raw .message in the UI; mark a deliberate one with `lint-allow: message`)', () => {
    const hits: string[] = [];
    for (const f of UI) code(f).split('\n').forEach((line, i) => {
      if (/\.message\b/.test(line) && !/lint-allow: message/.test(readFileSync(f, 'utf8').split('\n')[i])) hits.push(`${f}:${i + 1}`);
    });
    expect(hits).toEqual([]);
  });

  it('every check rule has a Chinese title', () => {
    const zh = readFileSync('apps/web/src/i18n.ts', 'utf8');
    const missing = RULES.map((r) => r.id).filter((id) => !zh.includes(`'${id}': '`));
    expect(missing).toEqual([]);
  });

  it('every dictionary key is used', () => {
    const dict = readFileSync('apps/web/src/i18n.ts', 'utf8');
    const keys = [...dict.slice(0, dict.indexOf('export type Key')).matchAll(/^ {2}'([\w.]+)':/gm)].map((m) => m[1]);
    const src = tracked('apps/web/src/**').filter((f) => /\.tsx?$/.test(f) && !f.endsWith('i18n.ts')).map((f) => readFileSync(f, 'utf8')).join('\n');
    // keys built from data (`tab.${id}`, `type.${mainType}`, …) count as used through their prefix
    const prefixes = [...(src + dict).matchAll(/`([\w.]+\.)\$\{/g)].map((m) => m[1]).concat(['type.']);
    const unused = keys.filter((k) => !src.includes(`'${k}'`) && !prefixes.some((p) => k.startsWith(p)));
    expect(unused).toEqual([]);
  });
});

describe('Workers: no run-time code generation anywhere in our sources', () => {
  it('no eval() or new Function()', () => {
    const hits = SOURCES.filter((f) => /\beval\s*\(|new\s+Function\s*\(/.test(code(f)));
    expect(hits).toEqual([]);
  });
});

describe('vendor model invariants (every real model satisfies them; generated models must too)', () => {
  it.each(FIXTURES)('%s: flat module tree and COMBOX parent references', (f) => {
    const findings = validate(fixture(f)).findings.filter((x) => x.rule === 'tree.flat' || x.rule === 'struct.parentType');
    expect(findings).toEqual([]);
  });

  it('the rules fire: a nested group and a STRING parent reference are errors', () => {
    const p = fixture('mq-q3.cmodel');
    const [a, b] = p.comp.more_module_info;
    a.more_module_info.push(b);
    p.comp.more_module_info.splice(1, 1);
    const parent = modules(p).flatMap((m) => m.comp.struct_param?.extend_params ?? []).find((e) => e.key === 'parentNodeUuid')!;
    parent.type = 1;
    const rules = validate(p).findings.map((x) => x.rule);
    expect(rules).toContain('tree.flat');
    expect(rules).toContain('struct.parentType');
  });

  it('a model rebuilt from its spec keeps them', async () => {
    const catalog = await loadCatalog();
    for (const f of FIXTURES.filter((x) => !x.startsWith('default'))) {
      const name = f.replace('.cmodel', '');
      catalog.addReference(name, new Uint8Array(readFileSync(`fixtures/${f}`)));
      const { spec } = extractSpec(fixture(f), catalog, { reference: name });
      const built = compileSpec(spec, catalog, new Uint8Array(readFileSync(`fixtures/${f}`))).project;
      expect(validate(built).findings.filter((x) => x.rule === 'tree.flat' || x.rule === 'struct.parentType'), f).toEqual([]);
    }
  });
});

describe('the repository explains itself (npm run map is generated from these)', () => {
  it('every source file starts with a comment saying what it is for', () => {
    const missing = SOURCES.filter((f) => !/^(#![^\n]*\n)?\s*(\/\*\*|\/\/)/.test(readFileSync(f, 'utf8')));
    expect(missing).toEqual([]);
  });

  it('a fresh clone has everything: every package any of our files imports is declared in a package.json', () => {
    // playwright once worked only on a machine that happened to have it installed globally
    const manifests = ['package.json', ...tracked('packages/*/package.json', 'apps/*/package.json')].map((f) => JSON.parse(readFileSync(f, 'utf8')));
    const declared = new Set(manifests.flatMap((m) => [m.name, ...Object.keys({ ...m.dependencies, ...m.devDependencies, ...m.peerDependencies })]));
    const files = tracked().filter((f) => /\.(ts|tsx|mjs|cjs|js)$/.test(f) && !f.includes('/generated/') && !f.startsWith('catalog/'));
    const missing = new Set<string>();
    for (const f of files) {
      for (const m of code(f).matchAll(/(?:\bfrom\s+|\bimport\s*\(\s*|\brequire\(\s*)['"]([^'"]+)['"]/g)) {
        const spec = m[1];
        if (/^(\.|\/|node:|cloudflare:|virtual:)/.test(spec)) continue;
        const name = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0];
        if (!declared.has(name)) missing.add(`${name} (${f})`);
      }
    }
    expect([...missing]).toEqual([]);
  });

  it('npm run map produces the overview', async () => {
    const { repoMap } = await import('../../scripts/repo-map');
    const map = await repoMap();
    expect(map).toMatch(/^# AMR Studio \d+\.\d+\.\d+/);
    for (const part of ['## Set up on a new computer', '## Commands', '## Check rules', '## MCP tools', '## Tests', 'fixtures/']) expect(map).toContain(part);
  }, 30000);
});

describe('repository hygiene', () => {
  const TEXT = tracked().filter((f) => /\.(md|ts|tsx|mjs|cjs|js|json|yaml|yml|proto|html|css|txt)$/.test(f) && !f.includes('/generated/'));

  it('every text file is UTF-8 without a BOM', () => {
    const bad = TEXT.filter((f) => {
      const b = readFileSync(f);
      if (b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) return true;
      try { new TextDecoder('utf-8', { fatal: true }).decode(b); return false; } catch { return true; }
    });
    expect(bad).toEqual([]);
  });

  it('docs and code do not contain personal home paths', () => {
    const hits = TEXT.filter((f) => !f.startsWith('catalog/') && /\/(Users|home)\/[a-z][\w.-]*\//.test(readFileSync(f, 'utf8')));
    expect(hits).toEqual([]);
  });

  it('every package, the MCP server and the Worker report the same version', () => {
    const root = JSON.parse(readFileSync('package.json', 'utf8')).version;
    const pkgs = tracked('packages/*/package.json', 'apps/*/package.json').map((f) => [f, JSON.parse(readFileSync(f, 'utf8')).version]);
    for (const [f, v] of pkgs) expect(v, f).toBe(root);
    expect(readFileSync('packages/mcp/src/version.ts', 'utf8')).toContain(`SERVER_VERSION = '${root}'`);
    expect(readFileSync('apps/worker/src/api.ts', 'utf8')).toContain(`VERSION = '${root}'`);
    // and nothing else spells a version out: everything imports one of those two constants
    const declared = new Set(['packages/mcp/src/version.ts', 'apps/worker/src/api.ts']);
    const copies = tracked('packages/*/src/**', 'packages/*/test/**', 'apps/*/src/**', 'apps/*/test/**')
      .filter((f) => /\.(ts|tsx|mjs|cjs)$/.test(f) && !declared.has(f) && !f.includes('/generated/'))
      .filter((f) => /['"`]5\.\d+\.\d+['"`]/.test(code(f)));
    expect(copies).toEqual([]);
  });
});
