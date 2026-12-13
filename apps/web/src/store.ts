/** App state (zustand): the open project, all-or-nothing edits with undo/redo, selection, screen, language and theme. */
import { create } from 'zustand';
import { localize } from './messages-zh';
import {
  findModule, messageOf, loadCatalog, nameOf, openCmodel, restore, saveCmodel, snapshot, uuidOf, validate,
  type Catalog, type ModuleRef, type Project, type Report, type Snapshot,
} from '@amr/core';

export type Tab = 'overview' | 'chassis' | 'properties' | 'layout' | 'wiring' | 'functions' | 'validate' | 'compare' | 'catalog';
export const TAB_ORDER: Tab[] = ['overview', 'chassis', 'properties', 'layout', 'wiring', 'functions', 'validate', 'compare', 'catalog'];
export type Lang = 'zh' | 'en';
export type Theme = 'system' | 'light' | 'dark';
export type UiMode = 'classic' | 'cockpit';

const initialUiMode = (): UiMode => {
  try {
    const q = new URLSearchParams(window.location.search).get('ui');
    if (q === 'classic' || q === 'cockpit') return q;
  } catch { /* ignore */ }
  return stored<UiMode>('amr.ui', ['classic', 'cockpit'], 'classic');
};

/** Per-browser conveniences; storage can be missing or throw (private windows), so every access is guarded. */
const stored = <T extends string>(key: string, allowed: readonly T[], fallback: T): T => {
  try {
    const v = localStorage.getItem(key) as T | null;
    return v && allowed.includes(v) ? v : fallback;
  } catch {
    return fallback;
  }
};
const remember = (key: string, value: string) => {
  try { localStorage.setItem(key, value); } catch { /* not kept: fine */ }
};
export function applyTheme(theme: Theme): void {
  if (theme === 'system') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
}
export interface Toast { kind: 'ok' | 'error'; text: string; id: number }

interface State {
  project: Project | null;
  /** Bumped after every change to the project; the proto objects are edited in place. */
  rev: number;
  report: Report | null;
  selected: string | null;
  tab: Tab;
  undo: Snapshot[];
  redo: Snapshot[];
  /** True when the project differs from what was last exported or saved. */
  unsaved: boolean;
  compare: Project | null;
  catalog: Catalog | null;
  toast: Toast | null;
  lang: Lang;
  theme: Theme;
  uiMode: UiMode;
  /** the new-model form is open */
  creating: boolean;

  open(bytes: Uint8Array, name: string): void;
  close(): void;
  /** Run an edit. Returns an error message when the edit was rejected (nothing changes then). */
  edit(fn: (p: Project) => void): string | null;
  undoOnce(): void;
  redoOnce(): void;
  select(id: string | null, tab?: Tab): void;
  setTab(tab: Tab): void;
  setCompare(p: Project | null): void;
  exportBytes(): Uint8Array;
  markSaved(): void;
  ensureCatalog(): Promise<Catalog>;
  notify(kind: Toast['kind'], text: string): void;
  setLang(lang: Lang): void;
  setTheme(theme: Theme): void;
  setUiMode(mode: UiMode): void;
  setCreating(on: boolean): void;
  /** Open a model built in memory (new model): it counts as unsaved. */
  openProject(project: Project): void;
}

const LIMIT = 50;
let toastId = 0;

export const useStore = create<State>((set, get) => ({
  project: null, rev: 0, report: null, selected: null, tab: 'overview', undo: [], redo: [], unsaved: false,
  compare: null, catalog: null, toast: null,
  lang: stored<Lang>('amr.lang', ['zh', 'en'], 'zh'),
  theme: stored<Theme>('amr.theme', ['system', 'light', 'dark'], 'system'),
  uiMode: initialUiMode(),
  creating: false,

  open(bytes, name) {
    const project = openCmodel(bytes, name);
    set({ project, rev: 0, report: validate(project), selected: null, tab: 'overview', undo: [], redo: [], unsaved: false, compare: null, creating: false });
  },
  openProject(project) {
    set({ project, rev: 0, report: validate(project), selected: null, tab: 'overview', undo: [], redo: [], unsaved: true, compare: null, creating: false });
  },
  setLang(lang) {
    remember('amr.lang', lang);
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    set({ lang });
  },
  setTheme(theme) {
    remember('amr.theme', theme);
    applyTheme(theme);
    set({ theme });
  },
  setUiMode(uiMode) {
    remember('amr.ui', uiMode);
    set({ uiMode });
  },
  setCreating(creating) {
    set({ creating });
  },
  close() {
    set({ project: null, report: null, selected: null, undo: [], redo: [], unsaved: false, compare: null });
  },
  edit(fn) {
    const { project, undo, rev } = get();
    if (!project) return 'No project is open';
    const before = snapshot(project);
    try {
      fn(project);
    } catch (err) {
      restore(project, before); // an edit either applies completely or not at all
      set({ rev: rev + 1 });
      return localize(get().lang, messageOf(err));
    }
    set({ rev: rev + 1, report: validate(project), undo: [...undo, before].slice(-LIMIT), redo: [], unsaved: true });
    return null;
  },
  undoOnce() {
    const { project, undo, redo, rev } = get();
    const prev = undo[undo.length - 1];
    if (!project || !prev) return;
    const now = snapshot(project);
    restore(project, prev);
    set({ rev: rev + 1, report: validate(project), undo: undo.slice(0, -1), redo: [...redo, now], unsaved: true });
  },
  redoOnce() {
    const { project, undo, redo, rev } = get();
    const next = redo[redo.length - 1];
    if (!project || !next) return;
    const now = snapshot(project);
    restore(project, next);
    set({ rev: rev + 1, report: validate(project), undo: [...undo, now], redo: redo.slice(0, -1), unsaved: true });
  },
  select(id, tab) {
    set(tab ? { selected: id, tab } : { selected: id });
  },
  setTab(tab) {
    set({ tab });
  },
  setCompare(compare) {
    set({ compare });
  },
  exportBytes() {
    const { project, rev } = get();
    if (!project) throw new Error('No project is open');
    const bytes = saveCmodel(project);
    set({ rev: rev + 1 });
    return bytes;
  },
  markSaved() {
    set({ unsaved: false });
  },
  async ensureCatalog() {
    const have = get().catalog;
    if (have) return have;
    const catalog = await loadCatalog();
    set({ catalog });
    return catalog;
  },
  notify(kind, text) {
    const id = ++toastId;
    set({ toast: { kind, text, id } });
    setTimeout(() => get().toast?.id === id && set({ toast: null }), kind === 'error' ? 6000 : 2500);
  },
}));

/** Modules are addressed by UUID in the UI (names can be edited); models without UUIDs fall back to the name. */
export const idOf = (m: ModuleRef): string => uuidOf(m.comp) || nameOf(m.comp);
export const selectedModule = (s: Pick<State, 'project' | 'selected'>): ModuleRef | undefined =>
  s.project && s.selected ? findModule(s.project, s.selected) : undefined;

export function download(bytes: Uint8Array, filename: string): void {
  const url = URL.createObjectURL(new Blob([bytes as unknown as BlobPart], { type: 'application/octet-stream' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
