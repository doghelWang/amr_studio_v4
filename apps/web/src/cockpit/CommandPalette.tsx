/** Cockpit command palette (Cmd/Ctrl+K): fuzzy jump to any module, parameter, engineering drawer or action. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { mainTypeOf, modules, nameOf, rows, subTypeOf } from '@amr/core';
import { typeLabel, useT, type Key } from '../i18n';
import { idOf, useStore } from '../store';

export type DrawerId = 'wiring' | 'functions' | 'validate' | 'compare' | 'catalog';

interface Hit {
  id: string;
  kind: 'module' | 'param' | 'drawer' | 'action';
  title: string;
  sub: string;
  run: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onDrawer,
  onFocus,
  onSave,
  onExport,
}: {
  open: boolean;
  onClose: () => void;
  onDrawer: (d: DrawerId) => void;
  onFocus: () => void;
  onSave: () => void;
  onExport: () => void;
}) {
  const t = useT();
  const project = useStore((s) => s.project);
  const rev = useStore((s) => s.rev);
  const select = useStore((s) => s.select);
  const setUiMode = useStore((s) => s.setUiMode);
  const undoOnce = useStore((s) => s.undoOnce);
  const redoOnce = useStore((s) => s.redoOnce);
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!open) return;
    setQ('');
    setIdx(0);
    const id = setTimeout(() => input.current?.focus(), 0);
    return () => clearTimeout(id);
  }, [open]);

  useEffect(() => {
    const item = listRef.current?.children[idx] as HTMLElement | undefined;
    item?.scrollIntoView?.({ block: 'nearest' });
  }, [idx]);

  const hits = useMemo<Hit[]>(() => {
    if (!project || !open) return [];
    const term = q.trim().toLowerCase();
    const out: Hit[] = [];

    const drawers: DrawerId[] = ['wiring', 'functions', 'validate', 'compare', 'catalog'];
    for (const d of drawers) {
      const label = t(`tab.${d}` as Key);
      if (!term || label.toLowerCase().includes(term) || d.includes(term)) {
        out.push({ id: `d:${d}`, kind: 'drawer', title: label, sub: t('ck.cmdDrawer'), run: () => { onDrawer(d); onClose(); } });
      }
    }

    const actions: { id: string; key: Key; run: () => void }[] = [
      { id: 'focus', key: 'ck.focusOn', run: () => { onFocus(); onClose(); } },
      { id: 'save', key: 'bar.save', run: () => { onSave(); onClose(); } },
      { id: 'export', key: 'bar.export', run: () => { onExport(); onClose(); } },
      { id: 'undo', key: 'bar.undo', run: () => { undoOnce(); onClose(); } },
      { id: 'redo', key: 'bar.redo', run: () => { redoOnce(); onClose(); } },
      { id: 'classic', key: 'ui.toClassic', run: () => { setUiMode('classic'); onClose(); } },
    ];
    for (const a of actions) {
      const label = t(a.key);
      if (!term || label.toLowerCase().includes(term) || a.id.includes(term)) {
        out.push({ id: `a:${a.id}`, kind: 'action', title: label, sub: t('ck.cmdAction'), run: a.run });
      }
    }

    const mods = modules(project);
    for (const m of mods) {
      const name = nameOf(m.comp);
      const mt = mainTypeOf(m.comp);
      const st = subTypeOf(m.comp);
      const label = `${typeLabel(t, mt)} · ${st}`;
      if (!term || name.toLowerCase().includes(term) || label.toLowerCase().includes(term)) {
        out.push({
          id: `m:${idOf(m)}`,
          kind: 'module',
          title: name,
          sub: label,
          run: () => { select(idOf(m)); onClose(); },
        });
      }
    }

    if (term.length >= 2) {
      let count = 0;
      for (const m of mods) {
        const modName = nameOf(m.comp);
        for (const r of rows(m.comp)) {
          if (r.hidden) continue;
          if (r.path.toLowerCase().includes(term) || r.desc.toLowerCase().includes(term)) {
            out.push({
              id: `p:${idOf(m)}:${r.path}`,
              kind: 'param',
              title: `${modName} · ${r.desc || r.key}`,
              sub: `${r.path} = ${String(r.value)}${r.unit ? ` ${r.unit}` : ''}`,
              run: () => { select(idOf(m)); onClose(); },
            });
            if (++count >= 24) break;
          }
        }
        if (count >= 24) break;
      }
    }
    return out.slice(0, 40);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project, rev, open, q]);

  useEffect(() => { setIdx(0); }, [q]);

  if (!open) return null;

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); onClose(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(i + 1, Math.max(0, hits.length - 1))); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter' && hits[idx]) { e.preventDefault(); hits[idx].run(); }
  };

  return (
    <div className="ck-palette-backdrop" onClick={onClose}>
      <div className="ck-palette" role="dialog" aria-modal="true" aria-label={t('ck.cmdPlaceholder')} onClick={(e) => e.stopPropagation()} onKeyDown={onKey}>
        <div className="ck-palette-head">
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('ck.cmdPlaceholder')}
            aria-label={t('ck.cmdPlaceholder')}
          />
          <kbd className="ck-kbd">{t('ck.esc')}</kbd>
        </div>
        <ul ref={listRef} className="ck-palette-list">
          {hits.length === 0 && <li className="ck-palette-empty">{t('ck.cmdEmpty')}</li>}
          {hits.map((h, i) => (
            <li key={h.id}>
              <button
                className={`ck-palette-item${i === idx ? ' on' : ''}`}
                onMouseEnter={() => setIdx(i)}
                onClick={h.run}
              >
                <span className={`ck-kind k-${h.kind}`}>{t(`ck.kind.${h.kind}` as Key)}</span>
                <span className="ck-palette-main">
                  <b>{h.title}</b>
                  <small>{h.sub}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
