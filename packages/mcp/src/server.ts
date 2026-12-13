/**
 * AMR Studio MCP server: tools for building, inspecting and checking .cmodel files through @amr/core.
 * Transport-independent: main.ts serves it over stdio; tests use the SDK's in-memory transport.
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import YAML from 'yaml';
import { z } from 'zod';
import {
  applyOps, assumedKey, buildPerformanceOps, buses, compileSpec, diffProjects, estimateChassisPerformance, extractSpec, findModule, ifaceValue, instances, interfacesOf, links, mainTypeOf,
  modules, nameOf, openCmodel, portLabel, productOf, reviewList, rows, RULES, slots, subTypeOf, validate, vendorOf, checkShape,
  type AmrSpec, type Level, type Op, type Project, type Provenance, type Source,
} from '@amr/core';
import type { Workspace } from './workspace.js';

import { SERVER_VERSION } from './version.js';
export { SERVER_VERSION };

type Json = Record<string, unknown> | unknown[];
const ok = (summary: string, data?: Json) => ({ content: [{ type: 'text' as const, text: data === undefined ? summary : `${summary}\n${JSON.stringify(data)}` }] });
const fail = (message: string) => ({ isError: true, content: [{ type: 'text' as const, text: message }] });

function guard<A>(fn: (args: A) => ReturnType<typeof ok> | Promise<ReturnType<typeof ok>>) {
  return async (args: A) => {
    try {
      return await fn(args);
    } catch (err) {
      return fail((err as Error).message);
    }
  };
}

const SpecInput = z.union([z.string(), z.record(z.string(), z.any())]).describe('The AMR spec, as YAML text or as an object (see resource amr://spec-schema)');
function parseSpec(input: string | Record<string, unknown>): AmrSpec {
  const spec = (typeof input === 'string' ? YAML.parse(input) : input) as AmrSpec;
  const errs = checkShape(spec);
  if (errs.length) throw new Error(`The spec is not valid:\n- ${errs.join('\n- ')}`);
  return spec;
}

function counts(p: Project, provenance: Provenance) {
  const r = validate(p);
  const review = reviewList(p, provenance);
  return {
    modules: modules(p).length, links: links(p).length, functions: instances(p).filter((i) => !i.empty).length,
    errors: r.errors, warnings: r.warnings, notes: r.infos,
    assumed: review.filter((x) => x.source === 'assumed').length, unconfirmedTemplateValues: review.filter((x) => x.source === 'template').length,
  };
}

function findingsOf(p: Project, level: Level) {
  const rank: Record<Level, number> = { error: 0, warning: 1, info: 2 };
  return validate(p).findings.filter((f) => rank[f.level] <= rank[level]).map((f) => ({ level: f.level, rule: f.rule, module: f.module, path: f.path, message: f.message }));
}

function describe(p: Project, provenance: Provenance) {
  const byType: Record<string, { name: string; sub: string; vendor?: string; product?: string; disabled?: boolean }[]> = {};
  for (const m of modules(p)) {
    (byType[mainTypeOf(m.comp) || 'other'] ??= []).push({
      name: nameOf(m.comp), sub: subTypeOf(m.comp), ...(vendorOf(m.comp) ? { vendor: vendorOf(m.comp) } : {}), ...(productOf(m.comp) ? { product: productOf(m.comp) } : {}), ...(m.comp.bool_disable ? { disabled: true } : {}),
    });
  }
  const busList = buses(p).map((b) => ({
    type: b.type,
    ports: b.ports.map((pt) => {
      const extra: Record<string, unknown> = {};
      for (const k of ['nodeId', 'ip', 'port', 'baudrate', 'protocol', 'resistor']) {
        const v = ifaceValue(pt.iface, k);
        if (v !== undefined && v !== '') extra[k] = v;
      }
      return { port: portLabel(pt), ...extra };
    }),
  }));
  const fns = instances(p).filter((i) => !i.empty).map((i) => ({ id: i.id, slot: i.slot, variant: i.variant, ...(i.label ? { storedAs: i.label } : {}), ...(i.enabled === false ? { enabled: false } : {}), params: i.params }));
  const prov: Record<string, number> = {};
  for (const v of Object.values(provenance)) prov[v.source] = (prov[v.source] ?? 0) + 1;
  return { summary: counts(p, provenance), modules: byType, buses: busList, functions: fns, provenance: prov };
}

export interface ServerOptions {
  /** Returns the address that opens a workspace model in AMR Studio (local viewer, or the Worker's own UI). */
  studioUrl?: (model: string) => Promise<string>;
  /** Where the server runs, for describe_model. */
  runtime?: string;
  /** JSON Schema validator for the SDK (the Worker passes one that needs no run-time code generation). */
  jsonSchemaValidator?: ConstructorParameters<typeof McpServer>[1] extends infer O ? O extends { jsonSchemaValidator?: infer V } ? V : never : never;
}

/** Build the MCP server on an initialised workspace. */
export function createServer(ws: Workspace, opts: ServerOptions = {}): McpServer {
  const server = new McpServer({ name: 'amr-studio', version: SERVER_VERSION }, {
    ...(opts.jsonSchemaValidator ? { jsonSchemaValidator: opts.jsonSchemaValidator } : {}),
    instructions: [
      'AMR Studio builds and checks AGV/AMR model files (.cmodel) in the workspace on this computer.',
      'Workflow: interview (prompt new_amr) → search_catalog / get_template → write a spec → check_spec → show the user the plan and every assumed value → apply_spec → validate → fix with edit_model → save_model.',
      'Rules: never invent a value silently. A number the user did not give is listed under `assumed` in the spec (or edit_model source "assumed") and shown to the user before save_model final. Prefer reference models (vendor files) as templates and bases: they reproduce what the vendor tool writes; generic catalog templates lack fields.',
    ].join('\n'),
  });
  const cur = () => ws.require();
  const basename = (p: string) => p.split(/[\\/]/).pop()!.replace(/\.cmodel$/i, '');

  /* ───────── workspace ───────── */

  server.registerTool('list_models', {
    title: 'List models', description: 'Models in the workspace with module count, errors, warnings, revisions and last change.',
    inputSchema: {}, annotations: { readOnlyHint: true },
  }, guard(async () => { const l = await ws.list(); return ok(`${l.length} model(s) in ${ws.root}`, l); }));

  server.registerTool('open_model', {
    title: 'Open model',
    description: 'Open a model by workspace name, reference name or file path. A file outside the workspace is imported as a new workspace model; the original file is never changed.',
    inputSchema: { model: z.string().describe('workspace model name, reference name, or path to a .cmodel'), as: z.string().optional().describe('name for the imported copy') },
  }, guard(async ({ model, as }: { model: string; as?: string }) => {
    const r = await ws.open(model, as);
    const c = await cur();
    return ok(`Opened ${r.name}${r.imported ? ' (imported into the workspace)' : ''}`, counts(c.project, c.provenance));
  }));

  server.registerTool('new_model', {
    title: 'New model',
    description: 'Create an empty model. base "blank" uses the built-in empty model; a reference name starts from that vendor model with its modules and functions cleared (keeps its capability library and format — preferred).',
    inputSchema: { name: z.string(), base: z.string().default('blank').describe('"blank" or a reference model name (see list_references)') },
  }, guard(async ({ name, base }: { name: string; base: string }) => {
    if (await ws.exists(name)) throw new Error(`A model named "${name}" already exists`);
    const spec: AmrSpec = { amr: name, base, ...(base !== 'blank' ? { clear: true } : {}), modules: [], links: [], functions: [] };
    const r = compileSpec(spec, ws.catalog);
    ws.current = { name, project: r.project, provenance: r.provenance, spec };
    await ws.commit('new_model', `empty model from ${base}`);
    return ok(`Created ${name} from ${base}`, counts(r.project, r.provenance));
  }));

  server.registerTool('save_model', {
    title: 'Save model',
    description: 'Write report.md for the open model. With final: true it refuses while there are validation errors or assumed values the user has not confirmed (use confirm_values after the user agrees).',
    inputSchema: { final: z.boolean().default(false) },
  }, guard(async ({ final }: { final: boolean }) => {
    const c = await cur();
    const r = validate(c.project);
    const review = reviewList(c.project, c.provenance);
    const assumed = review.filter((x) => x.source === 'assumed');
    if (final && (r.errors || assumed.length)) {
      return fail(`Not saved as final: ${r.errors} validation error(s), ${assumed.length} assumed value(s) not confirmed by the user.`);
    }
    const report = renderReport(c.name, c.project, c.provenance, final);
    const path = await ws.writeText(c.name, 'report.md', report);
    const rev = await ws.commit('save_model', final ? 'final' : 'saved');
    return ok(`Saved ${c.name} (revision ${rev.rev}${final ? ', final' : ''}). Files: ${ws.store.where(ws.file(c.name))}, ${path}`, counts(c.project, c.provenance));
  }));

  server.registerTool('export_model', {
    title: 'Export model', description: 'Copy the open model to a path outside the workspace (a folder or a file name). Never overwrites.',
    inputSchema: { path: z.string() },
  }, guard(async ({ path }: { path: string }) => ok(`Exported to ${await ws.exportTo(path)}`)));

  server.registerTool('undo', {
    title: 'Undo', description: 'Return the open model to its previous revision, byte for byte.', inputSchema: {},
  }, guard(async () => {
    const r = await ws.undo();
    const c = await cur();
    return ok(`${r.summary}`, counts(c.project, c.provenance));
  }));

  server.registerTool('history', {
    title: 'History', description: 'Revisions of the open model with the tool call that made each.', inputSchema: {}, annotations: { readOnlyHint: true },
  }, guard(async () => { const c = await cur(); return ok(`History of ${c.name}`, await ws.history(c.name)); }));

  /* ───────── knowledge ───────── */

  server.registerTool('list_references', {
    title: 'List references',
    description: 'Vendor models loaded as references. Their modules are templates named "<reference>::<module>", and each can be a base for new_model / a spec.',
    inputSchema: {}, annotations: { readOnlyHint: true },
  }, guard(() => {
    const refs = ws.catalog.references.map((r) => ({ name: r, modules: ws.catalog.entries.filter((e) => e.id.startsWith(`${r}::`)).length }));
    return ok(`${refs.length} reference model(s); add more with add_reference${ws.host.readExternal ? ` or by copying .cmodel files into ${ws.store.where('references')}` : ''}`, refs);
  }));

  server.registerTool('add_reference', {
    title: 'Add reference', description: 'Copy a vendor .cmodel (a file path, or a workspace model) into the workspace references so its modules become templates.',
    inputSchema: { path: z.string(), name: z.string().optional() },
  }, guard(async ({ path, name }: { path: string; name?: string }) => {
    const src = await ws.readModel(path);
    const refName = name ?? basename(src.name);
    await ws.addReference(refName, src.bytes);
    return ok(`Added ${refName} as a reference`);
  }));

  server.registerTool('search_catalog', {
    title: 'Search catalog',
    description: 'Find module templates by product, vendor, type, name or interface, in the catalog and the reference models. Reference modules ("ref::module") reproduce vendor files exactly and are preferred.',
    inputSchema: { query: z.string().default(''), main_type: z.string().optional(), limit: z.number().int().min(1).max(200).default(40) },
    annotations: { readOnlyHint: true },
  }, guard(({ query, main_type, limit }: { query: string; main_type?: string; limit: number }) => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = ws.catalog.entries.filter((e) => (!main_type || e.mainType === main_type) && words.every((w) => [e.id, e.name, e.desc, e.mainType, e.subType, e.vendor, e.product, e.interfaces].some((f) => f.toLowerCase().includes(w))));
    hits.sort((a, b) => Number(b.id.includes('::')) - Number(a.id.includes('::')));
    return ok(`${hits.length} template(s)${hits.length > limit ? `, first ${limit}` : ''}`, hits.slice(0, limit).map((e) => ({ id: e.id, type: `${e.mainType}/${e.subType}`, vendor: e.vendor || undefined, product: e.product || undefined, modules: e.components, interfaces: e.interfaces || undefined })));
  }));

  server.registerTool('get_template', {
    title: 'Get template',
    description: 'What a template adds: modules, ports, and editable parameters (path, type, unit, range, options, default). Use the paths in spec params and edit_model.',
    inputSchema: { id: z.string(), filter: z.string().optional().describe('only parameters whose path or description contains this'), include_hidden: z.boolean().default(false) },
    annotations: { readOnlyHint: true },
  }, guard(({ id, filter, include_hidden }: { id: string; filter?: string; include_hidden: boolean }) => {
    const t = ws.catalog.template(id);
    const comps = [...t.module_componets, ...t.more_module_info.flatMap((g) => g.module_componets)];
    const f = filter?.toLowerCase();
    return ok(`Template ${id}: ${comps.length} module(s)`, comps.map((c) => ({
      name: nameOf(c), type: `${mainTypeOf(c)}/${subTypeOf(c)}`,
      ports: interfacesOf(c).map((i) => `${i.key}(${i.type})${i.linked_interface_uuid.length ? '*' : ''}`),
      params: rows(c).filter((r) => (include_hidden || !r.hidden) && !r.readonly && (!f || r.path.toLowerCase().includes(f) || r.desc.toLowerCase().includes(f)))
        .map((r) => ({ path: r.path, desc: r.desc || undefined, type: r.type, value: r.value, unit: r.unit || undefined, ...(r.min !== undefined && r.max !== undefined && r.max > r.min ? { range: [r.min, r.max] } : {}), ...(r.options ? { options: r.options.map((o) => o.key) } : {}), ...(r.required ? { required: true } : {}) })),
    })));
  }));

  server.registerTool('list_function_slots', {
    title: 'List function slots',
    description: 'Function slots from the capability library of the open model (or of a reference / blank): variants, their parameters and which module types each module parameter accepts.',
    inputSchema: { slot: z.string().optional().describe('one slot for full detail; omit for the overview'), library: z.string().optional().describe('reference name or "blank"; default: open model') },
    annotations: { readOnlyHint: true },
  }, guard(async ({ slot, library }: { slot?: string; library?: string }) => {
    const p = library ? openCmodel(library === 'blank' ? ws.catalog.blank() : (await ws.readModel(library)).bytes) : (await cur()).project;
    const all = slots(p);
    if (!slot) return ok(`${all.length} slot(s)`, all.map((s) => ({ slot: s.slot, desc: s.desc, repeatable: s.repeatable, instances: s.instances, variants: s.variants.map((v) => v.key) })));
    const s = all.find((x) => x.slot === slot);
    if (!s) throw new Error(`No slot "${slot}"`);
    return ok(`${slot}: ${s.variants.length} variant(s)`, s as unknown as Json);
  }));

  /* ───────── build ───────── */

  const baseBytes = async (spec: AmrSpec): Promise<Uint8Array | undefined> => (!spec.base || spec.base === 'blank' || ws.catalog.reference(spec.base) ? undefined : (await ws.readModel(spec.base)).bytes);

  server.registerTool('check_spec', {
    title: 'Check spec',
    description: 'Dry run: compile the spec without writing anything. Returns what would be built, validation findings, and values to confirm with the user (assumed, or still template defaults in poses, connected ports, chassis limits, required fields).',
    inputSchema: { spec: SpecInput }, annotations: { readOnlyHint: true },
  }, guard(async ({ spec }: { spec: string | Record<string, unknown> }) => {
    const s = parseSpec(spec);
    const r = compileSpec(s, ws.catalog, await baseBytes(s));
    return ok(`Spec ${s.amr} compiles`, {
      ...counts(r.project, r.provenance), added: r.added, derived: r.derived,
      findings: findingsOf(r.project, 'warning'), review: reviewList(r.project, r.provenance).slice(0, 150),
    });
  }));

  server.registerTool('apply_spec', {
    title: 'Apply spec',
    description: 'Build the model described by the spec (from its base, so applying again gives the same result) and make it the open model. The spec is stored with the model; later edit_model calls are appended to it.',
    inputSchema: { spec: SpecInput },
  }, guard(async ({ spec }: { spec: string | Record<string, unknown> }) => {
    const s = parseSpec(spec);
    const r = compileSpec(s, ws.catalog, await baseBytes(s));
    ws.current = { name: s.amr, project: r.project, provenance: r.provenance, spec: s };
    const rev = await ws.commit('apply_spec', `${r.added.length} module(s), ${r.functions.length} function(s)`);
    return ok(`Built ${s.amr} (revision ${rev.rev})`, { ...counts(r.project, r.provenance), derived: r.derived, findings: findingsOf(r.project, 'warning') });
  }));

  server.registerTool('extract_spec', {
    title: 'Extract spec',
    description: 'Describe the open model (or a given model) as a spec: modules with the parameters that differ from their templates, links, functions. Use it to start "like model X but…", then edit the spec and apply_spec.',
    inputSchema: { model: z.string().optional(), reference: z.string().optional().describe('use this reference model\'s modules as templates and it (cleared) as base — reproduces vendor files exactly') },
    annotations: { readOnlyHint: true },
  }, guard(async ({ model, reference }: { model?: string; reference?: string }) => {
    const p = model ? openCmodel((await ws.readModel(model)).bytes, basename(model)) : (await cur()).project;
    const r = extractSpec(p, ws.catalog, { reference });
    return ok(`Spec for ${p.name}${r.notes.length ? ` (${r.notes.length} note(s): values a template cannot hold)` : ''}`, { spec: YAML.stringify(r.spec, { lineWidth: 0 }), notes: r.notes.slice(0, 80) });
  }));

  const OpSchema = z.object({ op: z.enum(['add', 'copy', 'shape', 'remove', 'rename', 'enable', 'set', 'pose', 'link', 'unlink', 'addFunction', 'setFunction', 'removeFunction', 'switchFunction']) }).passthrough();
  server.registerTool('edit_model', {
    title: 'Edit model',
    description: [
      'Apply a list of edits to the open model, all or nothing. Operations:',
      '{op:"set", module, path, value} · {op:"pose", module, x,y,z,roll,pitch,yaw, parent} · {op:"shape", module, l?,w?,h?} (outline, mm) · {op:"link"|"unlink", a:"module.port", b:"module.port"}',
      '{op:"add", template, name?, names?, group?} · {op:"copy", module, name, pose?} · {op:"remove"|"enable"|"rename", module, enabled?, to?}',
      '{op:"addFunction", slot, variant, params, enabled?} · {op:"setFunction", id, params} · {op:"removeFunction", id} · {op:"switchFunction", id, enabled} (V2.0 files only: an instance switched off is ignored by the firmware)',
      'source: "spec" when the user stated the values, "assumed" when they are your proposal (they must then be confirmed).',
    ].join('\n'),
    inputSchema: { ops: z.array(OpSchema).min(1), source: z.enum(['spec', 'assumed']).default('spec') },
  }, guard(async ({ ops: raw, source }: { ops: Record<string, unknown>[]; source: Source }) => {
    const ops = raw as unknown as Op[];
    const c = await cur();
    const r = applyOps(c.project, ops, ws.catalog);
    for (const w of r.written) c.provenance[`${w.module}|${w.path}`] = { source, value: w.value };
    for (const op of ops) {
      if (op.op !== 'rename') continue;
      for (const k of Object.keys(c.provenance)) if (k.startsWith(`${op.module}|`)) { c.provenance[`${op.to}|${k.split('|')[1]}`] = c.provenance[k]; delete c.provenance[k]; }
    }
    if (c.spec) {
      c.spec.edits = [...(c.spec.edits ?? []), ...ops];
      if (source === 'assumed') c.spec.assumed = [...new Set([...(c.spec.assumed ?? []), ...r.written.map((w) => `${w.module}|${w.path}`)])];
    }
    const rev = await ws.commit('edit_model', ops.map((o) => o.op).join(', '));
    return ok(`Applied ${r.applied} edit(s) (revision ${rev.rev})`, { ...counts(c.project, c.provenance), added: r.added, functions: r.functions, findings: findingsOf(c.project, 'warning') });
  }));

  server.registerTool('confirm_values', {
    title: 'Confirm values',
    description: 'Record that the user confirmed values ("module|path" items, or all_assumed / all_template). Only call after the user has actually agreed.',
    inputSchema: { items: z.array(z.string()).default([]), all_assumed: z.boolean().default(false), all_template: z.boolean().default(false) },
  }, guard(async ({ items, all_assumed, all_template }: { items: string[]; all_assumed: boolean; all_template: boolean }) => {
    const c = await cur();
    const review = reviewList(c.project, c.provenance);
    const pick = new Set(items.map(assumedKey));
    let n = 0;
    for (const x of review) {
      const key = `${x.module}|${x.path}`;
      if (pick.has(key) || (all_assumed && x.source === 'assumed') || (all_template && x.source === 'template')) {
        c.provenance[key] = { source: 'spec', value: x.value };
        n++;
      }
    }
    if (c.spec?.assumed) c.spec.assumed = c.spec.assumed.filter((k) => c.provenance[assumedKey(k)]?.source !== 'spec');
    const rev = await ws.commit('confirm_values', `${n} value(s) confirmed`);
    return ok(`${n} value(s) confirmed (revision ${rev.rev})`, counts(c.project, c.provenance));
  }));

  /* ───────── inspect ───────── */

  server.registerTool('describe_model', {
    title: 'Describe model', description: 'Overview of the open model: modules by type, buses with node IDs and IPs, configured functions, value origins, validation counts.',
    inputSchema: {}, annotations: { readOnlyHint: true },
  }, guard(async () => { const c = await cur(); return ok(`${c.name} (server ${SERVER_VERSION}${opts.runtime ? `, ${opts.runtime}` : ''})`, describe(c.project, c.provenance)); }));

  server.registerTool('get_module', {
    title: 'Get module',
    description: 'Live parameters of one module (selected options only), with type, unit, range, options and where each value came from.',
    inputSchema: { module: z.string(), filter: z.string().optional(), include_hidden: z.boolean().default(false), offset: z.number().int().min(0).default(0), limit: z.number().int().min(1).max(400).default(150) },
    annotations: { readOnlyHint: true },
  }, guard(async ({ module, filter, include_hidden, offset, limit }: { module: string; filter?: string; include_hidden: boolean; offset: number; limit: number }) => {
    const c = await cur();
    const m = findModule(c.project, module);
    if (!m) throw new Error(`No module "${module}"`);
    const f = filter?.toLowerCase();
    const all = rows(m.comp).filter((r) => (include_hidden || !r.hidden) && (!f || r.path.toLowerCase().includes(f) || r.desc.toLowerCase().includes(f)));
    const peers = interfacesOf(m.comp).filter((i) => i.linked_interface_uuid.length).map((i) => i.key);
    return ok(`${module}: ${all.length} parameter(s)${all.length > offset + limit ? `, showing ${offset}–${offset + limit}` : ''}; connected ports: ${peers.join(', ') || 'none'}`,
      all.slice(offset, offset + limit).map((r) => ({ path: r.path, desc: r.desc || undefined, value: r.value, unit: r.unit || undefined, ...(r.options ? { options: r.options.map((o) => o.key) } : {}), ...(r.min !== undefined && r.max !== undefined && r.max > r.min ? { range: [r.min, r.max] } : {}), from: c.provenance[`${module}|${r.path}`]?.source ?? 'template' })));
  }));

  server.registerTool('find_params', {
    title: 'Find parameters', description: 'Search parameter paths and descriptions (Chinese or English) across all modules of the open model.',
    inputSchema: { query: z.string(), limit: z.number().int().min(1).max(300).default(80) }, annotations: { readOnlyHint: true },
  }, guard(async ({ query, limit }: { query: string; limit: number }) => {
    const q = query.toLowerCase();
    const out: unknown[] = [];
    for (const m of modules((await cur()).project)) for (const r of rows(m.comp)) {
      if (r.path.toLowerCase().includes(q) || r.desc.toLowerCase().includes(q)) out.push({ module: nameOf(m.comp), path: r.path, desc: r.desc || undefined, value: r.value, unit: r.unit || undefined });
    }
    return ok(`${out.length} match(es)`, out.slice(0, limit));
  }));

  /* ───────── check ───────── */

  server.registerTool('validate', {
    title: 'Validate', description: 'Check the open model (or a given one). Findings carry rule id, module and parameter path.',
    inputSchema: { level: z.enum(['error', 'warning', 'info']).default('warning'), model: z.string().optional() }, annotations: { readOnlyHint: true },
  }, guard(async ({ level, model }: { level: Level; model?: string }) => {
    const p = model ? openCmodel((await ws.readModel(model)).bytes) : (await cur()).project;
    const r = validate(p);
    return ok(`${r.errors} error(s), ${r.warnings} warning(s), ${r.infos} note(s)`, findingsOf(p, level));
  }));

  server.registerTool('review_values', {
    title: 'Review values',
    description: 'Values the user should confirm before a final save: assumed values, and template defaults in poses, connected ports, chassis limits and required fields.',
    inputSchema: { include_template: z.boolean().default(true), limit: z.number().int().min(1).max(500).default(200) }, annotations: { readOnlyHint: true },
  }, guard(async ({ include_template, limit }: { include_template: boolean; limit: number }) => {
    const c = await cur();
    const list = reviewList(c.project, c.provenance).filter((x) => include_template || x.source === 'assumed');
    return ok(`${list.filter((x) => x.source === 'assumed').length} assumed, ${list.filter((x) => x.source === 'template').length} template default(s)`, list.slice(0, limit));
  }));

  server.registerTool('diff_models', {
    title: 'Diff models', description: 'Semantic differences between two models (names, references, paths). a defaults to the open model.',
    inputSchema: { b: z.string(), a: z.string().optional(), limit: z.number().int().min(1).max(1000).default(200) }, annotations: { readOnlyHint: true },
  }, guard(async ({ a, b, limit }: { a?: string; b: string; limit: number }) => {
    const pa = a ? openCmodel((await ws.readModel(a)).bytes, a) : (await cur()).project;
    const pb = openCmodel((await ws.readModel(b)).bytes, b);
    const d = diffProjects(pa, pb);
    const changes = d.modules.flatMap((m) => m.changes.map((c) => ({ module: m.module, ...c })));
    return ok(`${d.total} difference(s)`, { onlyInA: d.removed, onlyInB: d.added, changes: changes.slice(0, limit), functions: d.functions.slice(0, limit), capabilityLibrary: d.abilities.length, otherFiles: d.files });
  }));

  server.registerTool('estimate_performance', {
    title: 'Estimate chassis performance',
    description: 'Calculate recommended chassis speeds, accelerations, decelerations and rotation limits (Idle & Full Load) from self weight, payload, wheels and motors. Read-only: returns a preview and ops for edit_model. The figures rest on assumed physics (floor friction, efficiency, …), so apply the ops only after showing them to the user, with edit_model source "assumed": they must then be confirmed before a final save. Items listed in "missing" are not estimated (nothing is guessed).',
    inputSchema: {
      self_weight_kg: z.number().positive().optional().describe('vehicle self weight in kg (defaults to chassis selfWeight)'),
      load_weight_kg: z.number().min(0).optional().describe('payload weight in kg (defaults to chassis totalLoadWeight)'),
      climbing_angle_deg: z.number().min(0).max(45).optional().describe('max climbing angle in degrees'),
      motor_torque_nm: z.number().positive().optional().describe('rated torque per driving motor in N·m when the model has torque = 0'),
      friction: z.number().positive().max(1.5).optional().describe('floor static friction coefficient μ (default 0.4)'),
      cargo_friction: z.number().positive().max(1.5).optional().describe('cargo slip friction coefficient μ_cargo (default 0.25)'),
      efficiency: z.number().positive().max(1).optional().describe('mechanical transmission efficiency η (default 0.88)'),
      use_peak_torque: z.boolean().optional().describe('scale driving torque by motor overCurrCoef for peak acceleration'),
    },
    annotations: { readOnlyHint: true },
  }, guard(async (args: {
    self_weight_kg?: number; load_weight_kg?: number; climbing_angle_deg?: number; motor_torque_nm?: number;
    friction?: number; cargo_friction?: number; efficiency?: number; use_peak_torque?: boolean;
  }) => {
    const c = await cur();
    const est = estimateChassisPerformance(c.project, {
      selfWeightKg: args.self_weight_kg,
      loadWeightKg: args.load_weight_kg,
      climbingAngleDeg: args.climbing_angle_deg,
      motorTorqueNm: args.motor_torque_nm,
    }, {
      ...(args.friction !== undefined ? { friction: args.friction } : {}),
      ...(args.cargo_friction !== undefined ? { cargoFriction: args.cargo_friction } : {}),
      ...(args.efficiency !== undefined ? { transmissionEfficiency: args.efficiency } : {}),
      ...(args.use_peak_torque !== undefined ? { usePeakTorque: args.use_peak_torque } : {}),
    });
    const ops = buildPerformanceOps(c.project, est);
    return ok(
      `Estimated ${est.items.length} chassis parameter(s)${est.missing.length ? ` (missing: ${est.missing.join(', ')})` : ''}. `
        + 'To apply: edit_model with these ops and source "assumed", after the user has seen them.',
      { ...est, ops, applyWith: { source: 'assumed' } } as unknown as Json,
    );
  }));

  server.registerTool('open_in_studio', {
    title: 'Open in AMR Studio',
    description: 'Start the local AMR Studio web UI (127.0.0.1 only) and return the address that opens a workspace model in it. Give the address to the user. Edits saved there become a new revision.',
    inputSchema: { model: z.string().optional().describe('default: the open model') },
  }, guard(async ({ model }: { model?: string }) => {
    if (!opts.studioUrl) throw new Error('This installation has no web UI');
    const name = model ?? (await cur()).name;
    if (!(await ws.exists(name))) throw new Error(`No workspace model "${name}"`);
    return ok(`Open ${await opts.studioUrl(name)}`);
  }));

  /* ───────── resources and prompt ───────── */

  server.registerResource('spec-schema', 'amr://spec-schema', { title: 'AMR spec schema', mimeType: 'application/json' }, async (uri) => ({ contents: [{ uri: uri.href, mimeType: 'application/json', text: JSON.stringify(SPEC_SCHEMA, null, 1) }] }));
  server.registerResource('rules', 'amr://rules', { title: 'Validation rules', mimeType: 'application/json' }, async (uri) => ({ contents: [{ uri: uri.href, mimeType: 'application/json', text: JSON.stringify(RULES.map((r) => ({ id: r.id, level: r.level, scope: r.scope, title: r.title }))) }] }));
  server.registerResource('catalog', 'amr://catalog', { title: 'Catalog index', mimeType: 'application/json' }, async (uri) => {
    const idx: Record<string, string[]> = {};
    for (const e of ws.catalog.entries) (idx[`${e.mainType}/${e.subType}`] ??= []).push(e.id);
    return { contents: [{ uri: uri.href, mimeType: 'application/json', text: JSON.stringify(idx) }] };
  });

  server.registerPrompt('new_amr', {
    title: 'New AMR interview', description: 'Checklist for collecting what is needed to generate a new AMR model.',
    argsSchema: { name: z.string().optional(), like: z.string().optional() },
  }, ({ name, like }: { name?: string; like?: string }) => ({
    messages: [{ role: 'user', content: { type: 'text', text: interviewText(name, like) } }],
  }));

  return server;
}

function interviewText(name?: string, like?: string): string {
  return `We are going to generate an AMR model${name ? ` called ${name}` : ''}${like ? `, starting from ${like}` : ''} with AMR Studio.
Ask me only for what is still missing, a few questions at a time, and confirm the plan before building:

1. Base: a similar existing vehicle (reference model) or blank; vehicle name.
2. Chassis & drive: drive type (differential / steering wheels), footprint L×W×H, motion center offsets, wheel radius and track, motors (rated rpm, gear ratio, encoder), drivers, max speed / acceleration idle and full load, payload.
3. Controller: main controller model; I/O boards; which ports are used for what.
4. Sensors: each lidar / camera / code reader / gyro — product, mounting x, y, z, roll, pitch, yaw relative to the motion center, field of view, IP and port.
5. Safety: e-stops and where, bumpers, obstacle-avoidance lasers and their zones, safety controller if any.
6. Network & buses: CAN buses and node IDs, terminators, IP plan.
7. Power: battery type, voltage, capacity, BMS link; chargers.
8. Functions: navigation type(s), lights, buttons, actuators (lift / rotate) with their sensors.

Rules for you: map each part with search_catalog (prefer reference modules "ref::module"); write a spec; run check_spec; show me a table of modules, wiring, functions, and every value you assumed or that is still a template default in a safety-relevant place. Build with apply_spec only after I confirm, then validate and fix. Never fill in a value without telling me.`;
}

function renderReport(name: string, p: Project, provenance: Provenance, final: boolean): string {
  const d = describe(p, provenance);
  const f = validate(p).findings.filter((x) => x.level !== 'info');
  const review = reviewList(p, provenance);
  const lines = [
    `# ${name}`, '', `Generated by AMR Studio MCP ${SERVER_VERSION} · ${new Date().toISOString()} · ${final ? '**final**' : 'draft'}`, '',
    `| Modules | Links | Functions | Errors | Warnings | Assumed | Template defaults to review |`, '|---|---|---|---|---|---|---|',
    `| ${d.summary.modules} | ${d.summary.links} | ${d.summary.functions} | ${d.summary.errors} | ${d.summary.warnings} | ${d.summary.assumed} | ${d.summary.unconfirmedTemplateValues} |`, '',
    '## Modules', '', '| Type | Module | Sub type | Vendor / product |', '|---|---|---|---|',
    ...Object.entries(d.modules).flatMap(([t, ms]) => ms.map((m) => `| ${t} | ${m.name}${m.disabled ? ' (disabled)' : ''} | ${m.sub} | ${[m.vendor, m.product].filter(Boolean).join(' / ')} |`)), '',
    '## Buses', '', ...d.buses.map((b) => `- **${b.type}**: ${b.ports.map((pt) => `${pt.port}${'nodeId' in pt ? ` (node ${pt.nodeId})` : ''}${'ip' in pt ? ` (${pt.ip})` : ''}`).join(', ')}`), '',
    '## Functions', '', '| Slot | Variant | Parameters |', '|---|---|---|',
    ...d.functions.map((x) => `| ${x.slot} | ${x.variant} | ${Object.entries(x.params).map(([k, v]) => `${k}=${v}`).join(', ')} |`), '',
    '## Findings', '', ...(f.length ? f.map((x) => `- **${x.level}** \`${x.rule}\` ${x.module ?? ''}: ${x.message}`) : ['None.']), '',
    '## Values to confirm', '', ...(review.length ? ['| Module | Parameter | Value | Origin |', '|---|---|---|---|', ...review.slice(0, 400).map((x) => `| ${x.module} | ${x.path} | ${x.value} | ${x.source} |`)] : ['None.']),
  ];
  return lines.join('\n') + '\n';
}

/** JSON Schema of the spec (resource amr://spec-schema). */
export const SPEC_SCHEMA = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'AMR spec',
  type: 'object',
  required: ['amr'],
  properties: {
    amr: { type: 'string', description: 'model name' },
    base: { type: 'string', description: '"blank", a reference model name, or a workspace model / path' },
    clear: { type: 'boolean', description: 'start from the base without its modules and functions' },
    modules: {
      type: 'array', items: {
        type: 'object', properties: {
          template: { type: 'string', description: 'catalog id or "<reference>::<module>"; omit to change an existing module' },
          name: { type: 'string' }, names: { type: 'object', additionalProperties: { type: 'string' }, description: 'rename modules of an assembly template' },
          group: { type: 'string' }, sys: { type: 'string' },
          params: { type: 'object', additionalProperties: { type: ['string', 'number', 'boolean'] }, description: 'row path → value (see get_template)' },
          pose: { type: 'object', properties: { x: { type: 'number' }, y: { type: 'number' }, z: { type: 'number' }, roll: { type: 'number' }, pitch: { type: 'number' }, yaw: { type: 'number' }, parent: { type: 'string' } } },
          enabled: { type: 'boolean' }, remove: { type: 'boolean' },
        },
      },
    },
    links: { type: 'array', items: { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 2 }, description: '["module.port", "module.port"]' },
    unlink: { type: 'array', items: { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 2 } },
    allocate: {
      type: 'object', properties: {
        canNodeIds: { type: 'array', items: { type: 'object', properties: { bus: { type: 'string', description: 'controller port, e.g. MainController.CAN_2' }, start: { type: 'integer' } } } },
        ips: { type: 'array', items: { type: 'object', properties: { bus: { type: 'string' }, prefix: { type: 'string', description: 'e.g. 192.168.1' }, start: { type: 'integer' } } } },
      },
    },
    functions: {
      type: 'array', items: {
        type: 'object', properties: {
          slot: { type: 'string' }, variant: { type: 'string' }, params: { type: 'object' }, as: { type: 'string' }, key: { type: 'string' }, clone: { type: 'boolean' }, enabled: { type: 'boolean' },
          id: { type: 'string', description: 'existing instance to change / remove' }, remove: { type: 'boolean' },
        },
      },
    },
    edits: { type: 'array', description: 'raw edit_model operations applied last' },
    assumed: { type: 'array', items: { type: 'string' }, description: '"module|path" or "module.pose.x" values proposed by Claude, not yet confirmed' },
  },
};
