/** Spatial CAD Cockpit workspace: full-bleed live vehicle stage surrounded by floating HUD rails and slide-up drawers. */
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { estimateChassisPerformance, modules } from '@amr/core';
import { saveProject } from '../api';
import { CheckTab } from '../components/CheckTab';
import { FunctionsTab } from '../components/FunctionsTab';
import { ModuleTree } from '../components/ModuleTree';
import { Prefs, SwitchModelBtn } from '../components/Prefs';
import { CatalogTab, CompareTab } from '../components/Tabs';
import { WiringTab } from '../components/WiringTab';
import { useErrorText, useT, type Key } from '../i18n';
import { download, useStore } from '../store';
import { CommandPalette, type DrawerId } from './CommandPalette';
import { InspectorPanel } from './InspectorPanel';

const LayoutTab = lazy(() => import('../components/LayoutTab').then((m) => ({ default: m.LayoutTab })));
const DOCK_TABS: DrawerId[] = ['wiring', 'functions', 'validate', 'compare', 'catalog'];

export function CockpitWorkspace() {
  const t = useT();
  const errText = useErrorText();
  const project = useStore((s) => s.project);
  const rev = useStore((s) => s.rev);
  const report = useStore((s) => s.report);
  const unsaved = useStore((s) => s.unsaved);
  const undoLen = useStore((s) => s.undo.length);
  const redoLen = useStore((s) => s.redo.length);
  const undoOnce = useStore((s) => s.undoOnce);
  const redoOnce = useStore((s) => s.redoOnce);
  const exportBytes = useStore((s) => s.exportBytes);
  const markSaved = useStore((s) => s.markSaved);
  const close = useStore((s) => s.close);
  const notify = useStore((s) => s.notify);
  const selected = useStore((s) => s.selected);
  const select = useStore((s) => s.select);
  const storeTab = useStore((s) => s.tab);

  const [leftOpen, setLeftOpen] = useState(() => (typeof window === 'undefined' ? true : window.innerWidth >= 1360));
  const [rightOpen, setRightOpen] = useState(true);
  const [drawer, setDrawer] = useState<DrawerId | null>(null);
  const [drawerTall, setDrawerTall] = useState(false);
  const [palette, setPalette] = useState(false);
  const [inspMode, setInspMode] = useState<'vehicle' | 'chassis'>('chassis');

  const toggleFocus = () => {
    const zen = leftOpen || rightOpen || drawer !== null;
    setLeftOpen(!zen);
    setRightOpen(!zen);
    if (zen) setDrawer(null);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const inInput = !!el && (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA');
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((v) => !v);
      } else if (e.key === 'Escape' && drawer && !palette && !inInput) {
        setDrawer(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawer, palette]);

  // Opening a module automatically reveals the right inspector and compacts any full-height drawer covering it
  useEffect(() => {
    if (selected) {
      setRightOpen(true);
      setDrawerTall(false);
    }
  }, [selected]);

  // Bridge setTab() calls made by reused Classic screens (OverviewTab, PropertiesTab, etc.) into Cockpit drawers/inspector
  const prevTab = useMemo(() => ({ current: storeTab }), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (storeTab === prevTab.current) return;
    prevTab.current = storeTab;
    if (DOCK_TABS.includes(storeTab as DrawerId)) setDrawer(storeTab as DrawerId);
    else if (storeTab === 'chassis') { setInspMode('chassis'); setRightOpen(true); select(null); }
    else if (storeTab === 'overview') { setInspMode('vehicle'); setRightOpen(true); select(null); }
  }, [storeTab, prevTab, select]);

  const telemetry = useMemo(() => {
    if (!project) return null;
    const est = estimateChassisPerformance(project);
    return {
      mods: modules(project).length,
      mass: est.summary.totalWeightKg ?? est.summary.selfWeightKg,
      speed: est.summary.theoreticalSpeedMmS,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project, rev]);

  if (!project || !telemetry) return null;

  const onExport = () => {
    download(exportBytes(), `${project.name}.cmodel`);
    markSaved();
  };
  const onSave = async () => {
    try {
      await saveProject(project.name, exportBytes(), modules(project).length);
      markSaved();
      notify('ok', t('bar.saved', { name: project.name }));
    } catch (err) {
      notify('error', t('bar.saveFailed', { msg: errText(err) }));
    }
  };
  const onClose = () => {
    if (!unsaved || confirm(t('bar.closeConfirm'))) close();
  };
  const toggleDrawer = (id: DrawerId) => {
    setDrawer((cur) => {
      const next = cur === id ? null : id;
      if (next === 'compare') setDrawerTall(true);
      return next;
    });
  };

  return (
    <div className="ck-root">
      {/* Top Avionics Telemetry Bar */}
      <header className="ck-bar">
        <div className="ck-brand-group">
          <span className="ck-signal" aria-hidden="true" />
          <strong className="ck-brand">{t('app.name')}</strong>
          <span className="ck-project" title={project.name}>
            {project.name}{unsaved && <em> · {t('bar.edited')}</em>}
          </span>
        </div>

        <div className="ck-telemetry">
          <span className="ck-pill">{t('bar.modules', { n: telemetry.mods })}</span>
          {telemetry.mass !== undefined && <span className="ck-pill">{t('ck.telMass', { kg: telemetry.mass })}</span>}
          {telemetry.speed !== undefined && <span className="ck-pill">{t('ck.telSpeed', { v: Math.round(telemetry.speed) })}</span>}
          {report && (
            <button
              className={`ck-health${report.errors ? ' bad' : report.warnings ? ' warn' : ' ok'}`}
              onClick={() => toggleDrawer('validate')}
              title={t('bar.openCheck')}
            >
              <span>{t('bar.errors', { n: report.errors })}</span>
              <span>·</span>
              <span>{t('bar.warnings', { n: report.warnings })}</span>
            </button>
          )}
        </div>

        <button className="ck-cmd-btn" onClick={() => setPalette(true)} title={t('ck.cmdTitle')}>
          <span>{t('ck.cmdBtn')}</span>
          <kbd className="ck-kbd">{t('ck.cmdKey')}</kbd>
        </button>

        <span className="grow" />

        <div className="ck-actions">
          <button
            className="ghost"
            onClick={toggleFocus}
            title={t('ck.focusTitle')}
          >
            {t(leftOpen || rightOpen || drawer !== null ? 'ck.focusOn' : 'ck.focusOff')}
          </button>
          <button className="ghost" disabled={!undoLen} onClick={undoOnce} title={t('bar.undoTitle')}>{t('bar.undo')}</button>
          <button className="ghost" disabled={!redoLen} onClick={redoOnce} title={t('bar.redoTitle')}>{t('bar.redo')}</button>
          <SwitchModelBtn />
          <button className="ghost" onClick={onSave}>{t('bar.save')}</button>
          <button className="primary" onClick={onExport}>{t('bar.export')}</button>
          <button className="ghost" onClick={onClose}>{t('bar.close')}</button>
          <Prefs />
        </div>
      </header>

      {/* Full-bleed Spatial Stage + Floating HUD Rails */}
      <div className={`ck-stage-wrap${leftOpen ? ' has-left' : ''}${rightOpen ? ' has-right' : ''}`}>
        <main className="ck-stage">
          <Suspense fallback={<p className="empty">{t('lay.loading3d')}</p>}>
            <LayoutTab />
          </Suspense>
        </main>

        {/* Left Floating Outliner Rail */}
        <aside className={`ck-rail ck-left${leftOpen ? ' open' : ''}`}>
          <div className="ck-rail-head">
            <span>{t('ck.outliner')}</span>
            <button className="ghost small" onClick={() => toggleDrawer('catalog')} title={t('tab.catalog')}>+</button>
            <button className="ghost small" onClick={() => setLeftOpen(false)} title={t('ck.collapse')}>‹</button>
          </div>
          {leftOpen && <ModuleTree />}
        </aside>
        {!leftOpen && (
          <button className="ck-rail-tab ck-tab-left" onClick={() => setLeftOpen(true)} title={t('ck.outliner')}>
            {t('ck.outliner')} ›
          </button>
        )}

        {/* Right Floating Context Inspector */}
        <aside className={`ck-rail ck-right${rightOpen ? ' open' : ''}`}>
          <div className="ck-rail-head">
            <button className="ghost small" onClick={() => setRightOpen(false)} title={t('ck.collapse')}>›</button>
            <span>{t('ck.inspector')}</span>
          </div>
          {rightOpen && <InspectorPanel mode={inspMode} onMode={setInspMode} />}
        </aside>
        {!rightOpen && (
          <button className="ck-rail-tab ck-tab-right" onClick={() => setRightOpen(true)} title={t('ck.inspector')}>
            ‹ {t('ck.inspector')}
          </button>
        )}

        {/* Bottom Slide-up Engineering Drawer */}
        {drawer && (
          <section className={`ck-drawer${drawerTall ? ' tall' : ''}`} aria-label={t(`tab.${drawer}` as Key)}>
            <div className="ck-drawer-head">
              <strong>{t(`tab.${drawer}` as Key)}</strong>
              <span className="grow" />
              <button className="ghost small" onClick={() => setDrawerTall((v) => !v)}>
                {t(drawerTall ? 'ck.drawerCompact' : 'ck.drawerExpand')}
              </button>
              <button className="ghost small" onClick={() => setDrawer(null)}>{t('ck.close')}</button>
            </div>
            <div className={`ck-drawer-body${drawer === 'compare' ? ' drawer-compare' : ''}`}>
              {drawer === 'wiring' && <WiringTab />}
              {drawer === 'functions' && <FunctionsTab />}
              {drawer === 'validate' && <CheckTab />}
              {drawer === 'compare' && <CompareTab />}
              {drawer === 'catalog' && <CatalogTab />}
            </div>
          </section>
        )}

        {/* Bottom Engineering Dock */}
        <nav className="ck-dock" role="tablist" aria-label={t('ck.dockLabel')}>
          {DOCK_TABS.map((id) => (
            <button
              key={id}
              role="tab"
              aria-selected={drawer === id}
              className={drawer === id ? 'on' : ''}
              onClick={() => toggleDrawer(id)}
            >
              <span>{t(`tab.${id}` as Key)}</span>
              {id === 'validate' && report && report.errors > 0 && <span className="badge">{report.errors}</span>}
            </button>
          ))}
        </nav>
      </div>

      <CommandPalette
        open={palette}
        onClose={() => setPalette(false)}
        onDrawer={(d) => setDrawer(d)}
        onFocus={toggleFocus}
        onSave={() => void onSave()}
        onExport={onExport}
      />
    </div>
  );
}
