/** Language and colour theme switches. */
import { useT } from '../i18n';
import { useStore, type Theme } from '../store';

/** Language and colour theme (remembered per browser). */
export function Prefs() {
  const t = useT();
  const { lang, setLang, theme, setTheme } = useStore();
  return (
    <span className="prefs">
      <button className="ghost" title={t('lang.title')} onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')}>{t('lang.switch')}</button>
      <select value={theme} title={t('theme.title')} aria-label={t('theme.title')} onChange={(e) => setTheme(e.target.value as Theme)}>
        <option value="system">{t('theme.system')}</option>
        <option value="light">{t('theme.light')}</option>
        <option value="dark">{t('theme.dark')}</option>
      </select>
    </span>
  );
}
