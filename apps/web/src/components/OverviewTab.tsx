/** Screen 概览 (overview): identity (stored on the chassis), size, composition and open problems. */
import { useMemo } from 'react';
import { findModule, instances, setAttr, vehicleSummary, type Scalar } from '@amr/core';
import { typeLabel, useMessage, useRuleTitle, useT } from '../i18n';
import { idOf, useStore } from '../store';
import { InlineField } from './InlineField';

/** Vehicle at a glance: identity (editable, stored on the chassis module), size, composition, open problems. */
export function OverviewTab() {
  const t = useT();
  const rule = useRuleTitle();
  const msg = useMessage();
  const { project, rev, report, edit, notify, select, setTab } = useStore();
  const data = useMemo(() => {
    if (!project) return null;
    return { v: vehicleSummary(project), fns: instances(project).filter((i) => !i.empty).length };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project, rev]);
  if (!project || !data) return null;
  const { v } = data;
  const problems = (report?.findings ?? []).filter((f) => f.level !== 'info');
  const setChassis = (path: string) => (value: Scalar) => {
    const err = edit((p) => setAttr(p, findModule(p, idOf(v.chassis!))!, path, value));
    if (err) notify('error', err);
    return err;
  };

  return (
    <div className="overview">
      <h2>{project.name}</h2>
      <div className="cards">
        <section className="card">
          <h3>{t('ov.identity')}</h3>
          {v.chassis ? (
            <dl className="facts">
              <dt>{t('ov.driveType')}</dt><dd>{v.driveType}</dd>
              <dt>{t('ov.product')}</dt><dd>{v.product ?? '—'}</dd>
              <dt>{t('ov.vendor')}</dt><dd><InlineField value={v.vendor ?? ''} label={t('ov.vendor')} onCommit={setChassis('general/vender_name')} /></dd>
              <dt>{t('ov.version')}</dt><dd><InlineField value={v.version ?? ''} label={t('ov.version')} onCommit={setChassis('general/version_info')} /></dd>
              <dt>{t('ov.material')}</dt><dd><InlineField value={v.materialCode ?? ''} label={t('ov.material')} onCommit={setChassis('general/material_code')} /></dd>
              <dt>{t('ov.size')}</dt><dd>{v.size ? `${v.size.l} × ${v.size.w} × ${v.size.h} mm` : '—'}</dd>
            </dl>
          ) : <p className="muted">{t('ov.noChassis')}</p>}
          <button className="link" onClick={() => setTab('chassis')}>{t('ov.editChassis')}</button>
        </section>

        <section className="card">
          <h3>{t('ov.composition')} <span className="muted small">{t('ov.enabled', { n: v.enabled, total: v.modules })}</span></h3>
          <ul className="bars">
            {v.byType.map((x) => (
              <li key={x.type}>
                <span className="label">{typeLabel(t, x.type)}</span>
                <span className="bar-track"><span className="bar-fill" style={{ width: `${(x.count / Math.max(...v.byType.map((y) => y.count))) * 100}%` }} /></span>
                <span className="num">{x.count}</span>
              </li>
            ))}
          </ul>
          <p className="muted small">{t('ov.functions')}: {t('ov.functionsCount', { n: data.fns })}</p>
        </section>

        <section className="card wide">
          <h3>{t('ov.status')}</h3>
          {report && (
            <p className="chips">
              <span className={`dot error${report.errors ? '' : ' zero'}`}>{t('bar.errors', { n: report.errors })}</span>
              <span className={`dot warning${report.warnings ? '' : ' zero'}`}>{t('bar.warnings', { n: report.warnings })}</span>
            </p>
          )}
          {problems.length === 0 ? <p className="okline">{t('ov.allGood')}</p> : (
            <>
              <h4 className="muted">{t('ov.problems')}</h4>
              <ul className="findings">
                {problems.slice(0, 8).map((f, i) => {
                  const m = f.module ? findModule(project, f.module) : undefined;
                  return (
                    <li key={i} className={f.level}>
                      <b>{t(`chk.level.${f.level}`)}</b>
                      <span className="msg"><span className="rtitle">{rule(f.rule)}</span> {msg(f)}</span>
                      <span className="where">{m ? <button className="link" onClick={() => select(idOf(m), 'properties')}>{f.module}</button> : f.module}</span>
                    </li>
                  );
                })}
              </ul>
              {problems.length > 8 && <button className="link" onClick={() => setTab('validate')}>{t('ov.seeAll')}</button>}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
