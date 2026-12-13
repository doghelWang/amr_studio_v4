/** Screen 底盘与动力 (chassis & drive): outline, Idle/Full Load parameter pairs side by side, and each wheel's drive train. */
import { useMemo } from 'react';
import {
  applyOps, driveTrains, findModule, nameOf, rows, setAttr, shapeOf, vehicleSummary, type AttrRow, type Scalar,
} from '@amr/core';
import { useT } from '../i18n';
import { idOf, useStore } from '../store';
import { InlineField } from './InlineField';
import { PerformanceCalculator } from './PerformanceCalculator';
import { Field } from './PropertiesTab';

/** "(Idle)" and "(Full Load)" variants of one parameter, shown side by side. */
const LOAD = /\s*\((Idle|Full Load)\)\s*$/;
/** the same marker in a parameter's vendor description, e.g. "最大速度（空载）" (the column already says it) */
const LOAD_DESC = /\s*[（(]\s*(空载|满载|Idle|Full Load)\s*[）)]\s*$/i;
function pairRows(list: AttrRow[]): { base: string; idle?: AttrRow; full?: AttrRow; single?: AttrRow }[] {
  const out: { base: string; idle?: AttrRow; full?: AttrRow; single?: AttrRow }[] = [];
  const byBase = new Map<string, (typeof out)[number]>();
  for (const r of list) {
    const m = LOAD.exec(r.key);
    if (!m) { out.push({ base: r.key, single: r }); continue; }
    const base = r.key.replace(LOAD, '');
    let e = byBase.get(base);
    if (!e) { e = { base }; byBase.set(base, e); out.push(e); }
    if (m[1] === 'Idle') e.idle = r; else e.full = r;
  }
  return out;
}

const rowLabel = (r: AttrRow, base: string) => (r.desc && r.desc !== r.key ? r.desc.replace(LOAD_DESC, '') : base);

export function ChassisTab() {
  const t = useT();
  const { project, rev, edit, notify, select } = useStore();
  const data = useMemo(() => {
    if (!project) return null;
    const v = vehicleSummary(project);
    const chassisRows = v.chassis ? rows(v.chassis.comp).filter((r) => r.section === 'private' && !r.hidden) : [];
    const groups = [...new Set(chassisRows.map((r) => r.group))].map((g) => ({ group: g, rows: chassisRows.filter((r) => r.group === g) }));
    return { v, groups, trains: driveTrains(project), shape: v.chassis ? shapeOf(v.chassis.comp) : undefined };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project, rev]);
  if (!project || !data) return null;
  const { v } = data;
  if (!v.chassis) return <p className="empty">{t('ch.noChassis')}</p>;
  const chassisId = idOf(v.chassis);
  const report = (err: string | null) => { if (err) notify('error', err); return err; };
  const commitParam = (moduleId: string, path: string) => (value: Scalar) => report(edit((p) => setAttr(p, findModule(p, moduleId)!, path, value)));
  const commitShape = (k: 'l' | 'w' | 'h') => (value: Scalar) => report(edit((p) => applyOps(p, [{ op: 'shape', module: nameOf(findModule(p, chassisId)!.comp), [k]: Number(value) }])));
  const field = (moduleId: string) => (r: AttrRow) => <Field key={r.path} row={r} onCommit={commitParam(moduleId, r.path)} />;

  return (
    <div className="chassis">
      <h2>{nameOf(v.chassis.comp)} <span className="muted small">{v.driveType}</span></h2>

      <section className="section">
        <summary className="static">{t('ch.size')}</summary>
        {data.shape ? (
          <div className="dims">
            {(['l', 'w', 'h'] as const).map((k) => (
              <label key={k}>{t(k === 'l' ? 'ch.length' : k === 'w' ? 'ch.width' : 'ch.height')}
                <InlineField numeric value={data.shape![k]} unit="mm" label={t(k === 'l' ? 'ch.length' : k === 'w' ? 'ch.width' : 'ch.height')} onCommit={commitShape(k)} />
              </label>
            ))}
          </div>
        ) : <p className="muted pad">{t('ch.noShape')}</p>}
      </section>

      <PerformanceCalculator />

      {data.groups.map(({ group, rows: list }) => {
        const pairs = pairRows(list);
        const paired = pairs.some((x) => x.idle || x.full);
        return (
          <details key={group} className="section" open>
            <summary>{group} <span className="muted">{list.length}</span></summary>
            {paired ? (
              <table className="pairs">
                <thead><tr><th /><th>{t('ch.idle')}</th><th>{t('ch.full')}</th></tr></thead>
                <tbody>
                  {pairs.map((x) => (
                    <tr key={x.base} data-path={(x.single ?? x.idle ?? x.full)!.path}>
                      <td title={x.base}>{rowLabel(x.single ?? x.idle ?? x.full!, x.base)}</td>
                      {x.single ? (
                        <td colSpan={2}><InlineField numeric={typeof x.single.value === 'number'} value={x.single.value} unit={x.single.unit} label={x.base} onCommit={commitParam(chassisId, x.single.path)} /></td>
                      ) : (
                        <>
                          <td>{x.idle && <InlineField numeric value={x.idle.value} unit={x.idle.unit} label={x.idle.key} onCommit={commitParam(chassisId, x.idle.path)} />}</td>
                          <td>{x.full && <InlineField numeric value={x.full.value} unit={x.full.unit} label={x.full.key} onCommit={commitParam(chassisId, x.full.path)} />}</td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : list.map(field(chassisId))}
          </details>
        );
      })}

      <h3 className="sub">{t('ch.drive')}</h3>
      {data.trains.length === 0 && <p className="muted">{t('ch.noWheels')}</p>}
      {data.trains.map((tr) => {
        const wheelId = idOf(tr.wheel);
        return (
          <details key={wheelId} className="section train" open>
            <summary>{t('ch.wheel')}: <button className="link" onClick={() => select(wheelId, 'properties')}>{nameOf(tr.wheel.comp)}</button></summary>
            <table>
              <thead><tr><th>{t('ch.part')}</th><th>{t('ch.module')}</th><th>{t('ch.wired')}</th></tr></thead>
              <tbody>
                {tr.parts.map((part) => (
                  <tr key={part.path} className={part.module ? '' : 'bad'}>
                    <td><code>{part.role}</code></td>
                    <td>{part.module ? <button className="link" onClick={() => select(idOf(part.module!), 'properties')}>{part.name}</button> : t('ch.missing', { name: part.name })}</td>
                    <td>{part.wired.map((w) => <span key={idOf(w.module) + w.via} className="tag"><button className="link" onClick={() => select(idOf(w.module), 'properties')}>{nameOf(w.module.comp)}</button> {w.via}</span>)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {tr.params.length > 0 && (
              <details className="iface">
                <summary>{t('ch.wheelParams')} <span className="muted">{tr.params.length}</span></summary>
                {tr.params.filter((r) => !r.hidden).map(field(wheelId))}
              </details>
            )}
          </details>
        );
      })}
    </div>
  );
}
