// Module references (DATA_FIXED_E): rename follows them, module.reference checks them.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { addTemplate, bindings, findModule, FuncAttrType, loadCatalog, modules, nameOf, openCmodel, renameModule, rows, validate, type Project } from '../src/index';

const open = (f: string): Project => openCmodel(new Uint8Array(readFileSync(`fixtures/${f}.cmodel`)), f);
const refs = (p: Project) => validate(p).findings.filter((f) => f.rule === 'module.reference');
const relate = (p: Project, wheel: string) => rows(findModule(p, wheel)!.comp).find((r) => r.path === 'private/linkMotorAttr/relateMotor')!;

describe('module references', () => {
  it('no findings on any real vendor model', () => {
    for (const f of readdirSync('fixtures').filter((x) => x.endsWith('.cmodel'))) expect(refs(open(f.replace('.cmodel', ''))), f).toEqual([]);
  });

  it('rename follows into the wheel reference', () => {
    const p = open('mq-q3');
    renameModule(p, findModule(p, 'motor_L')!, 'motor_left_new');
    expect(relate(p, 'diffWheel_left').value).toBe('motor_left_new');
    expect(relate(p, 'diffWheel_right').value).toBe('motor_R');
    expect(refs(p)).toEqual([]);
  });

  it('a dangling reference is an error naming module and path', () => {
    const p = open('mq-q3');
    relate(p, 'diffWheel_left').el.string_fix = 'ghost_motor';
    const f = refs(p);
    expect(f.length).toBe(1);
    expect(f[0].module).toBe('diffWheel_left');
    expect(f[0].path).toContain('relateMotor');
    expect(validate(p).findings.find((x) => x.rule === 'module.reference')!.level).toBe('error');
  });

  it('a reference to a module of a type fixed_source does not accept is an error', () => {
    const p = open('mq-q3');
    relate(p, 'diffWheel_left').el.string_fix = 'battery';
    const f = refs(p);
    expect(f.length).toBe(1);
    expect(f[0].module).toBe('diffWheel_left');
  });

  it('empty and FIXED_RELATED_NONE mean "not set"', () => {
    const p = open('mq-q3');
    relate(p, 'diffWheel_left').el.string_fix = '';
    relate(p, 'diffWheel_right').el.string_fix = 'FIXED_RELATED_NONE';
    expect(refs(p)).toEqual([]);
  });

  it('only the selected COMBOX group is live', () => {
    const p = open('mq-q3');
    const motor = findModule(p, 'motor_L')!;
    const combo = rows(motor.comp).find((r) => r.type === 'combo' && r.el.combo_type!.type_groups.length > 1)!;
    const groups = combo.el.combo_type!.type_groups;
    const selected = groups.find((g) => g.key === combo.el.combo_type!.type_key)!;
    const other = groups.find((g) => g !== selected)!;
    const ref = (name: string) => ({ ...relate(p, 'diffWheel_left').el, key: 'probeRef', string_fix: name, fixed_source: ['driver/PMSMMotor'] });
    other.array_cmob_ele.push(ref('ghost_in_unselected') as never);
    expect(refs(p)).toEqual([]);
    selected.array_cmob_ele.push(ref('ghost_in_selected') as never);
    const f = refs(p);
    expect(f.length).toBe(1);
    expect(f[0].module).toBe('motor_L');
  });

  it('renaming an unreferenced module leaves references alone', () => {
    const p = open('mq-q3');
    renameModule(p, findModule(p, 'battery')!, 'battery_main');
    expect(relate(p, 'diffWheel_left').value).toBe('motor_L');
    expect(modules(p).map((m) => nameOf(m.comp))).toContain('battery_main');
    expect(refs(p)).toEqual([]);
  });

  it('an assembly added twice keeps its references inside itself', async () => {
    const catalog = await loadCatalog();
    const id = catalog.entries.find((e) => e.components > 1 && e.id.startsWith('DIFF_STEER_WHEELS_DOUBL'))!.id;
    const p = open('mq-q3');
    addTemplate(p, catalog.template(id));
    const second = addTemplate(p, catalog.template(id));
    const names = new Set(second.map((m) => nameOf(m.comp)));
    const refs2 = second.flatMap((m) => rows(m.comp).filter((r) => r.type === 'fixed' && r.value && r.value !== 'FIXED_RELATED_NONE'));
    expect(refs2.length).toBeGreaterThan(0);
    for (const r of refs2) expect(names.has(String(r.value)), `${r.path} -> ${r.value}`).toBe(true);
  });

  it('an assembly whose references point outside it is reported, not silently re-pointed', async () => {
    const catalog = await loadCatalog();
    const id = catalog.entries.find((e) => e.components > 1 && e.id.startsWith('DIFF_WHEELS'))!.id;
    const p = open('mq-q3');
    const added = addTemplate(p, catalog.template(id));
    const flagged = refs(p).filter((f) => added.some((m) => nameOf(m.comp) === f.module));
    expect(flagged.length).toBe(2); // the catalog wheel set names motors it does not contain
  });
});

describe('a reference to a disabled module', () => {
  // robot 10003: lifter (enabled) -> servoDriver motor-lift (disabled); the lift never initialised and the HMI showed a lifter fault
  it('is an error on the enabled module that depends on it', () => {
    const p = open('mq-q3');
    findModule(p, 'motor_L')!.comp.bool_disable = true;
    const f = refs(p);
    expect(f.map((x) => [x.module, x.code])).toEqual([['diffWheel_left', 'module.reference.disabled']]);
  });

  it('is fine when the referring module is disabled too', () => {
    const p = open('mq-q3');
    findModule(p, 'motor_L')!.comp.bool_disable = true;
    findModule(p, 'diffWheel_left')!.comp.bool_disable = true;
    expect(refs(p)).toEqual([]);
  });
});

describe('function bindings use FuncDesc\'s own attribute-type enum', () => {
  // In FuncDesc FIXED_E is 11 and 12 is DATA_COMBOX_E (CompDesc numbers them differently). A real robot model
  // (an actor's limit-IO trigger type, value CTL_EDGE_RISING) was reported as a dangling module reference.
  it('a DATA_COMBOX_E choice in a function is not a module reference', () => {
    const p = open('mq-q3-actuator');
    // the parameter group that holds the first real module reference
    const first = bindings(p)[0];
    const groups: { attr_params: unknown[] }[] = [];
    const walk = (o: unknown): void => {
      if (!o || typeof o !== 'object') return;
      if (Array.isArray(o)) return o.forEach(walk);
      if (Array.isArray((o as { attr_params?: unknown[] }).attr_params)) groups.push(o as { attr_params: unknown[] });
      Object.values(o).forEach(walk);
    };
    walk(p.func);
    const group = groups.find((g) => g.attr_params.includes(first.el))!;
    group.attr_params.push({
      key: 'pos_limit_io_trigger_type', type: FuncAttrType.DATA_COMBOX_E,
      combo_type: { type_key: 'CTL_EDGE_RISING', type_desc: '', type_groups: [{ key: 'CTL_EDGE_RISING', desc: '' }, { key: 'CTL_EDGE_FALLING', desc: '' }] },
    } as never);
    expect(bindings(p).map((b) => b.key)).not.toContain('pos_limit_io_trigger_type');
    expect(validate(p).findings.filter((f) => f.rule === 'func.binding')).toEqual([]);
  });

  it('every FIXED_E function parameter in the real models is still found', () => {
    for (const f of readdirSync('fixtures').filter((x) => x.endsWith('.cmodel'))) {
      const p = open(f.replace('.cmodel', ''));
      let fixed = 0;
      const walk = (o: unknown): void => {
        if (!o || typeof o !== 'object') return;
        if (Array.isArray(o)) return o.forEach(walk);
        if ((o as { type?: number }).type === FuncAttrType.FIXED_E && 'key' in o) fixed++;
        Object.values(o).forEach(walk);
      };
      walk(p.func);
      expect(bindings(p).length, f).toBe(fixed);
    }
  });
});
