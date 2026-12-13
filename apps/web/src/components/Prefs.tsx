/** Language, colour theme, UI layout mode switches and local model switcher button. */
import { useRef } from 'react';
import { useErrorText, useT } from '../i18n';
import { useStore, type Theme } from '../store';

/** Import a local .cmodel/.zip file to switch the active model directly from the workspace header. */
export function SwitchModelBtn() {
  const t = useT();
  const errText = useErrorText();
  const input = useRef<HTMLInputElement>(null);
  const unsaved = useStore((s) => s.unsaved);
  const open = useStore((s) => s.open);
  const notify = useStore((s) => s.notify);
  const onPick = () => {
    if (unsaved && !confirm(t('bar.switchConfirm'))) return;
    input.current?.click();
  };
  const onFile = async (file: File) => {
    const name = file.name.replace(/\.(cmodel|zip)$/i, '');
    try {
      open(new Uint8Array(await file.arrayBuffer()), name);
      notify('ok', t('bar.switched', { name }));
    } catch (err) {
      notify('error', `${file.name}: ${errText(err)}`);
    }
  };
  return (
    <>
      <button className="ghost" onClick={onPick} title={t('bar.switchTitle')}>{t('bar.switch')}</button>
      <input
        ref={input}
        type="file"
        accept=".cmodel,.zip"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void onFile(f);
          e.target.value = '';
        }}
      />
    </>
  );
}

/** Language, colour theme and UI mode (remembered per browser). */
export function Prefs() {
  const t = useT();
  const { lang, setLang, theme, setTheme, uiMode, setUiMode } = useStore();
  return (
    <span className="prefs">
      <button
        className={`ghost ui-switch${uiMode === 'cockpit' ? ' on' : ''}`}
        title={t('ui.switchTitle')}
        onClick={() => setUiMode(uiMode === 'cockpit' ? 'classic' : 'cockpit')}
      >
        {t(uiMode === 'cockpit' ? 'ui.toClassic' : 'ui.toCockpit')}
      </button>
      <button className="ghost" title={t('lang.title')} onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')}>{t('lang.switch')}</button>
      <select value={theme} title={t('theme.title')} aria-label={t('theme.title')} onChange={(e) => setTheme(e.target.value as Theme)}>
        <option value="system">{t('theme.system')}</option>
        <option value="light">{t('theme.light')}</option>
        <option value="dark">{t('theme.dark')}</option>
      </select>
    </span>
  );
}
