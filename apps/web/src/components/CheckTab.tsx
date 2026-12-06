/** Screen 校验与导出 (check & export): summary, every finding with its rule title, and export. */
import { useMemo, useState } from 'react';
import { findModule, instances, links, modules, type Level } from '@amr/core';
import { useMessage, useRuleTitle, useT } from '../i18n';
import { download, idOf, useStore } from '../store';

/** v4's 审计导出: the summary, every finding (jump to the module), and export. */
export function CheckTab() {
  const t = useT();
  const rule = useRuleTitle();
  const msg = useMessage();
  const { project, rev, report, select, exportBytes, markSaved } = useStore();
  const [levels, setLevels] = useState<Record<Level, boolean>>({ error: true, warning: true, info: false });
  const counts = useMemo(() => (project ? {
    modules: modules(project).length, links: links(project).length, functions: instances(project).filter((i) => !i.empty).length,
  } : null), [project, rev]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!project || !report || !counts) return null;
  const shown = report.findings.filter((f) => levels[f.level]);
  const count: Record<Level, number> = { error: report.errors, warning: report.warnings, info: report.infos };
  const onExport = () => { download(exportBytes(), `${project.name}.cmodel`); markSaved(); };

  return (
    <div className="validate">
      <section className="card">
        <h3>{t('chk.summary')}</h3>
        <div className="stats">
          <div><b>{counts.modules}</b><span>{t('chk.modules')}</span></div>
          <div><b>{counts.links}</b><span>{t('chk.links')}</span></div>
          <div><b>{counts.functions}</b><span>{t('chk.functions')}</span></div>
          <div className={report.errors ? 'error' : ''}><b>{report.errors}</b><span>{t('chk.errors')}</span></div>
          <div className={report.warnings ? 'warning' : ''}><b>{report.warnings}</b><span>{t('chk.warnings')}</span></div>
          <div><b>{report.infos}</b><span>{t('chk.notes')}</span></div>
        </div>
        <div className="actions">
          <p className={report.errors ? 'error-line' : 'okline'}>{report.errors ? t('chk.notReady') : t('chk.ready')}</p>
          <span className="grow" />
          <button className="primary" onClick={onExport}>{t('chk.export')}</button>
        </div>
      </section>

      <div className="filters">
        {(['error', 'warning', 'info'] as Level[]).map((l) => (
          <label key={l} className={`chip ${l}`}><input type="checkbox" checked={levels[l]} onChange={(e) => setLevels({ ...levels, [l]: e.target.checked })} /> {count[l]} {t(`chk.level.${l}`)}</label>
        ))}
      </div>
      {report.errors + report.warnings === 0 && <p className="okline">{t('chk.none')}</p>}
      <ul className="findings">
        {shown.map((f, i) => {
          const m = f.module ? findModule(project, f.module) : undefined;
          return (
            <li key={i} className={f.level}>
              <b>{t(`chk.level.${f.level}`)}</b>
              <span className="msg"><span className="rtitle">{rule(f.rule)}</span> {msg(f)}</span>
              <span className="where">
                {m ? <button className="link" onClick={() => select(idOf(m), 'properties')}>{f.module}</button> : f.module}
                {f.path && <code>{f.path}</code>}
                <code className="rule">{f.rule}</code>
              </span>
            </li>
          );
        })}
      </ul>
      {shown.length === 0 && report.findings.length > 0 && <p className="muted">{t('chk.nothingAtLevel')}</p>}
    </div>
  );
}
