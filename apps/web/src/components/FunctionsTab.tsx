/** Screen 功能映射 (functions): add, remove and set function instances from the capability library. */
import { useMemo, useState } from 'react';
import {
  activeParams, applyOps, checkReference, findModule, instances, modules, nameOf, slots, type Instance, type ParamSpec, type Scalar, type SlotSpec,
} from '@amr/core';
import { useT } from '../i18n';
import { idOf, useStore } from '../store';
import { InlineField } from './InlineField';

/** Value editor for one function parameter: module references offer only modules of an accepted type. */
function ParamEditor({ spec, value, names, onCommit }: { spec: ParamSpec; value: Scalar | undefined; names: { name: string; ok: boolean }[]; onCommit: (v: Scalar) => string | null }) {
  const t = useT();
  const current = value === undefined ? '' : String(value);
  if (spec.accepts) {
    const known = names.some((n) => n.name === current);
    return (
      <select value={current} aria-label={spec.key} onChange={(e) => onCommit(e.target.value)}>
        {!known && current !== '' && current !== 'NONE' && <option value={current}>{t('fn.missing', { name: current })}</option>}
        <option value="">{t('fn.notSet')}</option>
        {names.filter((n) => n.ok || n.name === current).map((n) => <option key={n.name} value={n.name}>{n.name}</option>)}
      </select>
    );
  }
  if (spec.options) {
    return (
      <select value={current} aria-label={spec.key} onChange={(e) => onCommit(e.target.value)}>
        {!spec.options.some((o) => o.key === current) && <option value={current}>{current || t('fn.notSet')}</option>}
        {spec.options.map((o) => <option key={o.key} value={o.key}>{o.desc && o.desc !== o.key ? `${o.key} — ${o.desc}` : o.key}</option>)}
      </select>
    );
  }
  const numeric = typeof spec.default === 'number' || ['int32', 'uint32', 'float', 'double', 'int64'].includes(spec.type);
  return <InlineField value={value ?? ''} numeric={numeric} unit={spec.unit} label={spec.key} onCommit={onCommit} />;
}

export function FunctionsTab() {
  const t = useT();
  const { project, rev, edit, notify, select } = useStore();
  const [slot, setSlot] = useState('');
  const [variant, setVariant] = useState('');
  const data = useMemo(() => {
    if (!project) return null;
    const all = slots(project);
    const list = instances(project);
    const bySlot = new Map<string, Instance[]>();
    for (const i of list) (bySlot.get(i.slot) ?? bySlot.set(i.slot, []).get(i.slot)!).push(i);
    return { all, bySlot, names: modules(project).map((m) => nameOf(m.comp)) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project, rev]);
  if (!project || !data) return null;

  const run = (op: Parameters<typeof applyOps>[1][number], ok?: string) => {
    const err = edit((p) => { applyOps(p, [op]); });
    if (err) notify('error', err); else if (ok) notify('ok', ok);
    return err;
  };
  const chosen = data.all.find((s) => s.slot === slot);
  const namesFor = (spec: ParamSpec) => data.names.map((name) => ({ name, ok: !checkReference(project, spec.accepts, name) }));
  const specOf = (s: SlotSpec | undefined, i: Instance) => s?.variants.find((v) => v.key === i.variant);

  return (
    <div className="functions">
      <p className="muted">{t('fn.intro')}</p>
      {data.all.length === 0 ? <p className="empty">{t('fn.noSlots')}</p> : (
        <div className="connect">
          <b>{t('fn.add')}</b>
          <select value={slot} onChange={(e) => { setSlot(e.target.value); setVariant(''); }} aria-label={t('fn.slot')}>
            <option value="">{t('fn.slot')}: {t('fn.choose')}</option>
            {data.all.map((s) => <option key={s.slot} value={s.slot}>{s.slot}{s.desc ? ` — ${s.desc}` : ''}</option>)}
          </select>
          <select value={variant} disabled={!chosen} onChange={(e) => setVariant(e.target.value)} aria-label={t('fn.variant')}>
            <option value="">{t('fn.variant')}: {t('fn.choose')}</option>
            {chosen?.variants.filter((v) => !v.empty).map((v) => <option key={v.key} value={v.key}>{v.desc && v.desc !== v.key ? `${v.key} — ${v.desc}` : v.key}</option>)}
          </select>
          <button className="primary" disabled={!slot || !variant} onClick={() => { if (!run({ op: 'addFunction', slot, variant, params: {} }, t('fn.added', { name: variant }))) setVariant(''); }}>{t('fn.addBtn')}</button>
        </div>
      )}
      {data.bySlot.size === 0 && <p className="empty">{t('fn.none')}</p>}
      {[...data.bySlot].map(([slotId, list]) => {
        const s = data.all.find((x) => x.slot === slotId);
        return (
          <section key={slotId} className="bus">
            <h3>{slotId} {s?.desc && <span className="muted small">{s.desc}</span>}</h3>
            {list.map((i) => {
              const v = specOf(s, i);
              // only what the current choices select, as a tree under the choice each parameter depends on;
              // anything stored that the choices do not select is still shown, at the end
              const active = activeParams(v?.params ?? [], i.params);
              const stray = (v?.params ?? []).filter((ps) => Object.prototype.hasOwnProperty.call(i.params, ps.key) && !active.some((a) => a.spec.key === ps.key));
              const params = [...active, ...stray.map((spec) => ({ spec, depth: 0 }))];
              return (
                <div key={i.id} className={`instance${i.empty || i.enabled === false ? ' empty-inst' : ''}`}>
                  <div className="inst-head">
                    <b>{i.label ?? i.variant}</b> <code className="muted">{i.key}</code>
                    {i.empty && <span className="tag">{t('fn.placeholder')}</span>}
                    {i.enabled === false && <span className="tag" title={t('fn.offHint')}>{t('fn.off')}</span>}
                    <span className="grow" />
                    {i.enabled !== undefined && (
                      <label className="small" title={t('fn.offHint')}>
                        <input type="checkbox" checked={i.enabled} onChange={(e) => run({ op: 'switchFunction', id: i.id, enabled: e.target.checked }, t(e.target.checked ? 'fn.switchedOn' : 'fn.switchedOff', { name: i.variant }))} /> {t('fn.on')}
                      </label>
                    )}
                    {!i.empty && <button className="ghost danger" onClick={() => run({ op: 'removeFunction', id: i.id }, t('fn.removed', { name: i.variant }))}>{t('fn.remove')}</button>}
                  </div>
                  {params.length > 0 && (
                    <table>
                      <tbody>
                        {params.map(({ spec: ps, depth }) => {
                          const value = i.params[ps.key];
                          const refErr = ps.accepts && value && value !== 'NONE' ? checkReference(project, ps.accepts, String(value)) : null;
                          const target = ps.accepts && typeof value === 'string' ? findModule(project, value) : undefined;
                          return (
                            <tr key={ps.key} className={refErr ? 'bad' : ''}>
                              <td
                                className={depth ? 'nested' : undefined}
                                style={depth ? { paddingLeft: `${0.5 + depth * 1.1}em` } : undefined}
                                title={[ps.key, ps.accepts && t('fn.accepts', { types: ps.accepts.join(', ') })].filter(Boolean).join('\n')}
                              >
                                {ps.desc || ps.key}
                                {refErr && ps.accepts && <div className="muted small">{t('fn.accepts', { types: ps.accepts.join(', ') })}</div>}
                              </td>
                              <td><ParamEditor spec={ps} value={value} names={ps.accepts ? namesFor(ps) : []} onCommit={(nv) => run({ op: 'setFunction', id: i.id, params: { [ps.key]: nv } })} /></td>
                              <td className="right">{target && <button className="link" onClick={() => select(idOf(target), 'properties')}>{t('ch.open')}</button>}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
