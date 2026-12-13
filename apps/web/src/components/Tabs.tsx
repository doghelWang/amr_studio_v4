/** Screens 对比 (compare two models) and 模块库 (module library: browse, filter, add). */
import { useEffect, useMemo, useRef, useState } from 'react';
import { addTemplate, diffProjects, openCmodel, type CatalogEntry, type Change, type Project } from '@amr/core';
import { typeLabel, useErrorText, useT } from '../i18n';
import { idOf, useStore } from '../store';
import { CompareVisual } from './CompareVisual';

/* ───────── Compare ───────── */

type CompareViewMode = 'both' | 'visual' | 'list';
type DiffFilter = 'all' | 'changed' | 'onlyA' | 'onlyB';

const val = (v: unknown) => (v === undefined ? <span className="muted">—</span> : String(v));
function splitPath(path: string): { prefix: string; leaf: string } {
  const i = path.lastIndexOf('/');
  return i > 0 ? { prefix: path.slice(0, i), leaf: path.slice(i + 1) } : { prefix: '', leaf: path };
}
function Changes({ list, nameA, nameB }: { list: Change[]; nameA: string; nameB: string }) {
  const t = useT();
  const [all, setAll] = useState(false);
  const shown = all ? list : list.slice(0, 60);
  return (
    <>
      <table className="diff">
        <thead>
          <tr>
            <th>{t('cmp.colParam')}</th>
            <th className="a" title={nameA}>{t('cmp.colA', { name: nameA })}</th>
            <th className="b" title={nameB}>{t('cmp.colB', { name: nameB })}</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((c) => {
            const { prefix, leaf } = splitPath(c.path);
            return (
              <tr key={c.path}>
                <td className="path" title={c.path}>
                  <span className="diff-leaf">{leaf}</span>
                  {prefix && <span className="diff-prefix">{prefix}</span>}
                </td>
                <td className="a">{val(c.a)}</td>
                <td className="b">{val(c.b)}</td>
              </tr>
            );
          })}
        </tbody>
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
  const [mode, setMode] = useState<CompareViewMode>('both');
  const [filter, setFilter] = useState<DiffFilter>('all');
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const diff = useMemo(() => (project && compare ? diffProjects(project, compare) : null), [project, compare, rev]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!project) return null;
  const onFile = async (file: File) => {
    try {
      setCompare(openCmodel(new Uint8Array(await file.arrayBuffer()), file.name));
      setPicked(null);
    } catch (err) {
      notify('error', `${file.name}: ${errText(err)}`);
    }
  };
  const q = query.trim().toLowerCase();
  const matchName = (name: string) => (!picked || picked === name) && (!q || name.toLowerCase().includes(q));
  const shownRemoved = diff && (filter === 'all' || filter === 'onlyA') ? diff.removed.filter(matchName) : [];
  const shownAdded = diff && (filter === 'all' || filter === 'onlyB') ? diff.added.filter(matchName) : [];
  const shownModules = diff && (filter === 'all' || filter === 'changed')
    ? diff.modules.filter((m) => (!picked || picked === m.module) && (!q || m.module.toLowerCase().includes(q) || m.changes.some((c) => c.path.toLowerCase().includes(q))))
    : [];

  const nameB = (compare as Project | null)?.name ?? '';

  return (
    <div className="compare">
      <div className="cmp-top-bar">
        <div className="cmp-file-group">
          <b>{t('cmp.with')}</b>
          <span className="cmp-file-name">{compare ? compare.name : <span className="muted">{t('cmp.noFile')}</span>}</span>
          <button className="primary small" onClick={() => input.current?.click()}>{compare ? t('cmp.another') : t('cmp.choose')}</button>
          {compare && <button className="ghost small" onClick={() => { setCompare(null); setPicked(null); }}>{t('cmp.clear')}</button>}
        </div>
        {diff && (
          <div className="cmp-kpi-group" title={t('cmp.total', { n: diff.total, a: project.name, b: nameB })}>
            <span className="cmp-kpi">{t('cmp.kpiTotal', { n: diff.total })}</span>
            <span className="cmp-kpi st-onlyA">{t('cmp.kpiOnlyA', { n: diff.removed.length })}</span>
            <span className="cmp-kpi st-onlyB">{t('cmp.kpiOnlyB', { n: diff.added.length })}</span>
            <span className="cmp-kpi st-changed">{t('cmp.kpiChanged', { n: diff.modules.length })}</span>
          </div>
        )}
        <span className="grow" />
        {diff && (
          <div className="seg" role="tablist">
            {(['both', 'visual', 'list'] as CompareViewMode[]).map((m) => (
              <button key={m} role="tab" aria-selected={mode === m} className={mode === m ? 'on' : ''} onClick={() => setMode(m)}>
                {t(`cmp.mode.${m}`)}
              </button>
            ))}
          </div>
        )}
        <input ref={input} type="file" accept=".cmodel,.zip" hidden data-testid="compare-input" onChange={(e) => { const f = e.target.files?.[0]; if (f) void onFile(f); e.target.value = ''; }} />
      </div>
      {!diff && <p className="empty">{t('cmp.hint', { name: project.name })}</p>}
      {diff && (
        <>
          {diff.total === 0 && <p className="okline">{t('cmp.same')}</p>}
          <div className={`cmp-split mode-${mode}`}>
            {(mode === 'both' || mode === 'visual') && (
              <CompareVisual
                projectA={project}
                projectB={compare as Project}
                diff={diff}
                selected={picked}
                onSelect={setPicked}
              />
            )}
            {(mode === 'both' || mode === 'list') && (
              <div className="cmp-list">
                <div className="cmp-list-bar">
                  <input
                    className="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t('cmp.search')}
                    aria-label={t('cmp.search')}
                  />
                  <div className="cmp-filters">
                    {(['all', 'changed', 'onlyA', 'onlyB'] as DiffFilter[]).map((f) => (
                      <button key={f} className={`chip${filter === f ? ' on' : ''}`} onClick={() => setFilter(f)}>
                        {t(`cmp.filter.${f}`)}
                      </button>
                    ))}
                  </div>
                  {picked && (
                    <button className="ghost small" onClick={() => setPicked(null)}>
                      {t('cmp.pickedTag', { name: picked })}
                    </button>
                  )}
                </div>

                {shownRemoved.length > 0 && (
                  <p className="cmp-tags">
                    <b>{t('cmp.onlyA')}</b>{' '}
                    {shownRemoved.map((n) => (
                      <button key={n} className={`tag a cmp-tag-btn${picked === n ? ' sel' : ''}`} onClick={() => setPicked(picked === n ? null : n)}>{n}</button>
                    ))}
                  </p>
                )}
                {shownAdded.length > 0 && (
                  <p className="cmp-tags">
                    <b>{t('cmp.onlyB')}</b>{' '}
                    {shownAdded.map((n) => (
                      <button key={n} className={`tag b cmp-tag-btn${picked === n ? ' sel' : ''}`} onClick={() => setPicked(picked === n ? null : n)}>{n}</button>
                    ))}
                  </p>
                )}
                {shownModules.map((m) => (
                  <details key={m.module} className={`section${picked === m.module ? ' cmp-picked' : ''}`} open={picked === m.module || shownModules.length <= 8}>
                    <summary className="cmp-sec-head" onClick={(e) => { if ((e.target as HTMLElement).closest('button')) return; setPicked(picked === m.module ? null : m.module); }}>
                      <span className="cmp-sec-name">{m.module}</span>
                      <span className="cmp-count-badge">{m.changes.length}</span>
                    </summary>
                    <Changes list={m.changes} nameA={project.name} nameB={nameB} />
                  </details>
                ))}
                {!picked && filter === 'all' && ([[t('cmp.functions'), diff.functions], [t('cmp.abilities'), diff.abilities], [t('cmp.files'), diff.files]] as const).map(([title, list]) => list.length > 0 && (
                  <details key={title} className="section" open={list.length <= 40}>
                    <summary className="cmp-sec-head">
                      <span className="cmp-sec-name">{title}</span>
                      <span className="cmp-count-badge">{list.length}</span>
                    </summary>
                    <Changes list={list} nameA={project.name} nameB={nameB} />
                  </details>
                ))}
              </div>
            )}
          </div>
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
