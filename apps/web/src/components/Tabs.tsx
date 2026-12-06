/** Screens 对比 (compare two models) and 模块库 (module library: browse, filter, add). */
import { useEffect, useMemo, useRef, useState } from 'react';
import { addTemplate, diffProjects, openCmodel, type CatalogEntry, type Change, type Project } from '@amr/core';
import { typeLabel, useErrorText, useT } from '../i18n';
import { idOf, useStore } from '../store';

/* ───────── Compare ───────── */

const val = (v: unknown) => (v === undefined ? <span className="muted">—</span> : String(v));
function Changes({ list }: { list: Change[] }) {
  const t = useT();
  const [all, setAll] = useState(false);
  const shown = all ? list : list.slice(0, 60);
  return (
    <>
      <table className="diff">
        <tbody>{shown.map((c) => <tr key={c.path}><td className="path">{c.path}</td><td className="a">{val(c.a)}</td><td className="b">{val(c.b)}</td></tr>)}</tbody>
      </table>
      {list.length > shown.length && <button className="link" onClick={() => setAll(true)}>{t('cmp.showAll', { n: list.length })}</button>}
    </>
  );
}

export function CompareTab() {
  const t = useT();
  const errText = useErrorText();
  const { project, rev, compare, setCompare, notify } = useStore();
  const input = useRef<HTMLInputElement>(null);
  const diff = useMemo(() => (project && compare ? diffProjects(project, compare) : null), [project, compare, rev]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!project) return null;
  const onFile = async (file: File) => {
    try {
      setCompare(openCmodel(new Uint8Array(await file.arrayBuffer()), file.name));
    } catch (err) {
      notify('error', `${file.name}: ${errText(err)}`);
    }
  };
  return (
    <div className="compare">
      <div className="connect">
        <b>{t('cmp.with')}</b>
        <span>{compare ? compare.name : <span className="muted">{t('cmp.noFile')}</span>}</span>
        <button className="primary" onClick={() => input.current?.click()}>{compare ? t('cmp.another') : t('cmp.choose')}</button>
        {compare && <button className="ghost" onClick={() => setCompare(null)}>{t('cmp.clear')}</button>}
        <input ref={input} type="file" accept=".cmodel,.zip" hidden data-testid="compare-input" onChange={(e) => { const f = e.target.files?.[0]; if (f) void onFile(f); e.target.value = ''; }} />
      </div>
      {!diff && <p className="empty">{t('cmp.hint', { name: project.name })}</p>}
      {diff && (
        <>
          <p className="summary">{t('cmp.total', { n: diff.total, a: project.name, b: (compare as Project).name })}</p>
          {diff.total === 0 && <p className="okline">{t('cmp.same')}</p>}
          {diff.removed.length > 0 && <p><b>{t('cmp.onlyA')}</b> {diff.removed.map((n) => <span key={n} className="tag a">{n}</span>)}</p>}
          {diff.added.length > 0 && <p><b>{t('cmp.onlyB')}</b> {diff.added.map((n) => <span key={n} className="tag b">{n}</span>)}</p>}
          {diff.modules.map((m) => (
            <details key={m.module} className="section" open={diff.modules.length <= 8}>
              <summary>{m.module} <span className="muted">{m.changes.length}</span></summary>
              <Changes list={m.changes} />
            </details>
          ))}
          {([[t('cmp.functions'), diff.functions], [t('cmp.abilities'), diff.abilities], [t('cmp.files'), diff.files]] as const).map(([title, list]) => list.length > 0 && (
            <details key={title} className="section" open={list.length <= 40}>
              <summary>{title} <span className="muted">{list.length}</span></summary>
              <Changes list={list} />
            </details>
          ))}
        </>
      )}
    </div>
  );
}

/* ───────── Library (catalog) ───────── */

export function CatalogTab() {
  const t = useT();
  const errText = useErrorText();
  const { project, catalog, ensureCatalog, edit, select, notify } = useStore();
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [failed, setFailed] = useState<string | null>(null);
  useEffect(() => { ensureCatalog().catch((e: unknown) => setFailed(errText(e))); }, [ensureCatalog]); // eslint-disable-line react-hooks/exhaustive-deps
  const all = useMemo(() => (catalog ? catalog.search(q) : []), [catalog, q]);
  const types = useMemo(() => [...new Set((catalog?.entries ?? []).map((e) => e.mainType || 'other'))].sort((a, b) => typeLabel(t, a).localeCompare(typeLabel(t, b))), [catalog, t]);
  const groups = useMemo(() => {
    const by = new Map<string, CatalogEntry[]>();
    for (const e of all) {
      const k = e.mainType || 'other';
      if (type && k !== type) continue;
      (by.get(k) ?? by.set(k, []).get(k)!).push(e);
    }
    return [...by].sort(([a], [b]) => a.localeCompare(b));
  }, [all, type]);
  if (!project) return null;
  if (failed) return <p className="empty">{t('cat.failed', { msg: failed })}</p>;
  if (!catalog) return <p className="empty">{t('cat.loading')}</p>;

  const add = (e: CatalogEntry) => {
    let first: string | null = null, count = 0;
    const err = edit((p) => {
      const added = addTemplate(p, catalog.template(e.id));
      first = idOf(added[0]);
      count = added.length;
    });
    if (err) return notify('error', err);
    notify('ok', count > 1 ? t('cat.addedMany', { n: count, id: e.id }) : t('cat.addedOne', { name: e.name || e.id }));
    select(first, 'properties');
  };
  return (
    <div className="catalog">
      <input className="search" placeholder={t('cat.search', { n: catalog.entries.length })} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('cat.search', { n: catalog.entries.length })} />
      <p className="chips">
        <button className={`chip${type === '' ? ' on' : ''}`} onClick={() => setType('')}>{t('cat.all')} {all.length}</button>
        {types.map((k) => {
          const n = all.filter((e) => (e.mainType || 'other') === k).length;
          return n > 0 && <button key={k} className={`chip${type === k ? ' on' : ''}`} onClick={() => setType(type === k ? '' : k)} title={k}>{typeLabel(t, k)} {n}</button>;
        })}
      </p>
      {groups.length === 0 && <p className="empty">{t('cat.noMatch', { q })}</p>}
      {groups.map(([main, list]) => (
        <section key={main} className="bus">
          <h3 title={main}>{typeLabel(t, main)} <span className="muted">{list.length}</span></h3>
          <table>
            <thead><tr><th>{t('cat.template')}</th><th>{t('cat.subType')}</th><th>{t('cat.vendor')}</th><th>{t('cat.interfaces')}</th><th /></tr></thead>
            <tbody>
              {list.map((e) => (
                <tr key={e.id}>
                  <td><b>{e.id}</b>{e.desc && <div className="muted">{e.desc}</div>}</td>
                  <td>{e.subType}{e.components > 1 && <div className="muted">{t('cat.assembly', { n: e.components })}</div>}</td>
                  <td>{[e.vendor, e.product].filter(Boolean).join(' / ') || <span className="muted">—</span>}</td>
                  <td className="muted small">{e.interfaces || '—'}</td>
                  <td className="right"><button className="primary" onClick={() => add(e)}>{t('cat.add')}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}
