/** The web app shell: welcome page, header (undo, save, export, language, theme), step navigation and the screens. */
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { modules } from '@amr/core';
import { ApiError, deleteProject, listProjects, loadProject, saveProject, setAccessToken, type SavedProject } from './api';
import { useErrorText, useT } from './i18n';
import { CatalogTab, CompareTab } from './components/Tabs';
import { ChassisTab } from './components/ChassisTab';
import { CheckTab } from './components/CheckTab';
import { FunctionsTab } from './components/FunctionsTab';
import { ModuleTree } from './components/ModuleTree';
import { NewModel } from './components/NewModel';
import { Prefs, SwitchModelBtn } from './components/Prefs';
import { OverviewTab } from './components/OverviewTab';
import { PropertiesTab } from './components/PropertiesTab';
import { WiringTab } from './components/WiringTab';
import { download, TAB_ORDER, useStore, type Tab } from './store';
import './cockpit/cockpit.css';

// the layout view pulls in three.js for its 3D mode, so it loads on first use
const LayoutTab = lazy(() => import('./components/LayoutTab').then((m) => ({ default: m.LayoutTab })));
const CockpitWorkspace = lazy(() => import('./cockpit/CockpitWorkspace').then((m) => ({ default: m.CockpitWorkspace })));

export function useOpenFile(): (file: File) => Promise<void> {
  const open = useStore((s) => s.open);
  const notify = useStore((s) => s.notify);
  const errText = useErrorText();
  return useCallback(async (file: File) => {
    try {
      open(new Uint8Array(await file.arrayBuffer()), file.name.replace(/\.(cmodel|zip)$/i, ''));
    } catch (err) {
      notify('error', `${file.name}: ${errText(err)}`);
    }
  }, [open, notify, errText]);
}


function Welcome() {
  const t = useT();
  const errText = useErrorText();
  const openFile = useOpenFile();
  const { open, notify, setCreating } = useStore();
  const input = useRef<HTMLInputElement>(null);
  const [saved, setSaved] = useState<SavedProject[] | null>(null);
  const [locked, setLocked] = useState(false);
  const [token, setToken] = useState('');
  const [over, setOver] = useState(false);
  const refresh = useCallback(() => listProjects().then((l) => { setSaved(l); setLocked(false); }).catch((e: unknown) => {
    setSaved(null);
    setLocked(e instanceof ApiError && e.status === 401);
  }), []);
  useEffect(() => void refresh(), [refresh]);
  // ?model=<name> opens a stored model directly (used by the MCP server's open_in_studio)
  useEffect(() => {
    const name = new URLSearchParams(window.location.search).get('model');
    if (!name) return;
    loadProject(name).then((b) => open(b, name)).catch((e: unknown) => notify('error', `${name}: ${errText(e)}`));
  }, [open, notify]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <main className="welcome">
      <div className="welcome-top"><h1>{t('app.name')}</h1><span className="grow" /><Prefs /></div>
      <p className="muted">{t('app.tagline')}</p>
      <div className="starts">
        <section className="start">
          <h2>{t('welcome.new')}</h2>
          <p className="muted">{t('welcome.newHint')}</p>
          <button className="primary" onClick={() => setCreating(true)}>{t('welcome.new')}</button>
        </section>
        <section
          className={`start drop${over ? ' over' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) void openFile(f); }}
        >
          <h2>{t('welcome.open')}</h2>
          <p className="muted">{t('welcome.drop')}</p>
          <button onClick={() => input.current?.click()}>{t('welcome.choose')}</button>
          <input ref={input} type="file" accept=".cmodel,.zip" hidden data-testid="file-input" onChange={(e) => { const f = e.target.files?.[0]; if (f) void openFile(f); e.target.value = ''; }} />
        </section>
      </div>
      {locked && (
        <section className="saved">
          <h2>{t('welcome.tokenTitle')}</h2>
          <p className="muted">{t('welcome.tokenHint')}</p>
          <form className="connect" onSubmit={(e) => { e.preventDefault(); setAccessToken(token); setToken(''); void refresh(); }}>
            <input type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} aria-label={t('welcome.token')} placeholder={t('welcome.token')} />
            <button className="primary" type="submit" disabled={!token.trim()}>{t('welcome.tokenOk')}</button>
          </form>
        </section>
      )}
      {saved && (
        <section className="saved">
          <h2>{t('welcome.saved')}</h2>
          {saved.length === 0 && <p className="muted">{t('welcome.savedNone')}</p>}
          <ul>
            {saved.map((p) => (
              <li key={p.name}>
                <button className="link" onClick={() => loadProject(p.name).then((b) => open(b, p.name)).catch((e: unknown) => notify('error', `${p.name}: ${errText(e)}`))}>{p.name}</button>
                <span className="muted">{t('welcome.modules', { n: p.modules ?? '?' })}{p.savedAt ? ` · ${new Date(p.savedAt).toLocaleString()}` : ''}</span>
                <button className="ghost danger" title={t('welcome.deleteTitle')} onClick={() => { if (confirm(t('welcome.deleteConfirm', { name: p.name }))) void deleteProject(p.name).then(refresh).catch((e: unknown) => notify('error', errText(e))); }}>{t('welcome.delete')}</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

function Header() {
  const t = useT();
  const errText = useErrorText();
  const { project, report, unsaved, undo, redo, undoOnce, redoOnce, exportBytes, markSaved, close, notify, select } = useStore();
  if (!project) return null;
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
  return (
    <header className="bar">
      <strong className="brand">{t('app.name')}</strong>
      <span className="project" title={project.name}>{project.name}{unsaved && <em> · {t('bar.edited')}</em>}</span>
      <span className="muted">{t('bar.modules', { n: modules(project).length })}</span>
      {report && (
        <button className="counts" onClick={() => select(null, 'validate')} title={t('bar.openCheck')}>
          <span className={`dot error${report.errors ? '' : ' zero'}`}>{t('bar.errors', { n: report.errors })}</span>
          <span className={`dot warning${report.warnings ? '' : ' zero'}`}>{t('bar.warnings', { n: report.warnings })}</span>
        </button>
      )}
      <span className="grow" />
      <button className="ghost" disabled={!undo.length} onClick={undoOnce} title={t('bar.undoTitle')}>{t('bar.undo')}</button>
      <button className="ghost" disabled={!redo.length} onClick={redoOnce} title={t('bar.redoTitle')}>{t('bar.redo')}</button>
      <SwitchModelBtn />
      <button className="ghost" onClick={onSave}>{t('bar.save')}</button>
      <button className="primary" onClick={onExport}>{t('bar.export')}</button>
      <button className="ghost" onClick={onClose}>{t('bar.close')}</button>
      <Prefs />
    </header>
  );
}

/** Screens that work on one selected module show the module tree beside them. */
const WITH_TREE = new Set<Tab>(['properties', 'layout', 'catalog']);

function Screen({ tab }: { tab: Tab }) {
  const t = useT();
  switch (tab) {
    case 'overview': return <OverviewTab />;
    case 'chassis': return <ChassisTab />;
    case 'properties': return <PropertiesTab />;
    case 'layout': return <Suspense fallback={<p className="empty">{t('lay.loading3d')}</p>}><LayoutTab /></Suspense>;
    case 'wiring': return <WiringTab />;
    case 'functions': return <FunctionsTab />;
    case 'validate': return <CheckTab />;
    case 'compare': return <CompareTab />;
    case 'catalog': return <CatalogTab />;
  }
}

export function App() {
  const t = useT();
  const { project, tab, setTab, toast, undoOnce, redoOnce, unsaved, creating, report, uiMode } = useStore();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redoOnce(); else undoOnce();
      }
    };
    const onLeave = (e: BeforeUnloadEvent) => { if (unsaved) e.preventDefault(); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('beforeunload', onLeave);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('beforeunload', onLeave); };
  }, [undoOnce, redoOnce, unsaved]);

  return (
    <div className="app">
      {project ? (
        uiMode === 'cockpit' ? (
          <Suspense fallback={<p className="empty">{t('lay.loading3d')}</p>}><CockpitWorkspace /></Suspense>
        ) : (
          <>
            <Header />
            <div className="workspace">
              <nav className="steps" role="tablist" aria-orientation="vertical">
                {TAB_ORDER.map((id, i) => (
                  <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
                    <span className="num">{i + 1}</span>{t(`tab.${id}`)}
                    {id === 'validate' && report && report.errors > 0 && <span className="badge">{report.errors}</span>}
                  </button>
                ))}
              </nav>
              {WITH_TREE.has(tab) && <ModuleTree />}
              <section className="main">
                <div className="panel"><Screen tab={tab} /></div>
              </section>
            </div>
          </>
        )
      ) : creating ? <NewModel /> : <Welcome />}
      {toast && <div className={`toast ${toast.kind}`} role="status" title="×" onClick={() => useStore.setState({ toast: null })}>{toast.text}</div>}
    </div>
  );
}
