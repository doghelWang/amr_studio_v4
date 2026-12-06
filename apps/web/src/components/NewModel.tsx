/** New-model form: identity plus chassis, wheel set, controller and navigation from the library, compiled through the spec compiler. */
import { useEffect, useMemo, useState } from 'react';
import { compileSpec, modules, newModelSpec, openCmodel, slots, type Catalog, type CatalogEntry } from '@amr/core';
import { useErrorText, useT } from '../i18n';
import { useStore } from '../store';
import { Prefs } from './Prefs';

const label = (e: CatalogEntry) => `${e.id}${e.vendor || e.product ? ` · ${[e.vendor, e.product].filter(Boolean).join(' ')}` : ''}${e.components > 1 ? ` (${e.components})` : ''}`;

/** New model from scratch: identity + chassis, wheel set, controller and navigation, all chosen from the library. */
export function NewModel() {
  const t = useT();
  const errText = useErrorText();
  const { ensureCatalog, setCreating, openProject, notify } = useStore();
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [f, setF] = useState({ name: '', vendor: '', material: '', version: 'V1.0', chassis: '', wheels: '', controller: '', navigation: '' });
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { ensureCatalog().then(setCatalog).catch((e: unknown) => setFailed(errText(e))); }, [ensureCatalog]); // eslint-disable-line react-hooks/exhaustive-deps

  const lists = useMemo(() => {
    if (!catalog) return null;
    const of = (type: string) => catalog.entries.filter((e) => e.mainType === type).sort((a, b) => a.id.localeCompare(b.id));
    const navi = slots(openCmodel(catalog.blank(), 'blank')).find((s) => s.slot.startsWith('locationAbility/navi'));
    return { chassis: of('chassis'), wheels: of('driveWheel').concat(catalog.entries.filter((e) => e.components > 1 && e.mainType !== 'driveWheel')), controllers: of('mainCPU'), navi };
  }, [catalog]);

  if (failed) return <main className="welcome"><p className="empty">{t('cat.failed', { msg: failed })}</p></main>;
  if (!catalog || !lists) return <main className="welcome"><p className="empty">{t('wizard.loading')}</p></main>;

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const create = () => {
    if (!f.name.trim()) return setError(t('wizard.needName'));
    if (!f.chassis) return setError(t('wizard.needChassis'));
    try {
      const spec = newModelSpec({
        name: f.name.trim(), chassis: f.chassis, wheels: f.wheels ? [f.wheels] : [], controller: f.controller || undefined,
        navigation: f.navigation && lists.navi ? { slot: lists.navi.slot, variant: f.navigation } : undefined,
        vendor: f.vendor.trim() || undefined, materialCode: f.material.trim() || undefined, version: f.version.trim() || undefined,
      });
      const { project } = compileSpec(spec, catalog);
      openProject(project);
      notify('ok', t('wizard.created', { name: project.name, n: modules(project).length }));
    } catch (err) {
      setError(errText(err));
    }
  };
  const pick = (k: 'chassis' | 'wheels' | 'controller', list: CatalogEntry[], optional: boolean) => (
    <select value={f[k]} onChange={set(k)} aria-label={t(`wizard.${k}`)}>
      <option value="">{optional ? t('wizard.none') : t('fn.choose')}</option>
      {list.map((e) => <option key={e.id} value={e.id}>{label(e)}</option>)}
    </select>
  );

  return (
    <main className="welcome wizard">
      <div className="welcome-top"><h1>{t('wizard.title')}</h1><span className="grow" /><Prefs /></div>
      <section className="section form">
        <h3>{t('wizard.identity')}</h3>
        <label>{t('wizard.name')}<input value={f.name} onChange={set('name')} autoFocus aria-label={t('wizard.name')} /></label>
        <label>{t('wizard.vendor')}<input value={f.vendor} onChange={set('vendor')} aria-label={t('wizard.vendor')} /></label>
        <label>{t('wizard.material')}<input value={f.material} onChange={set('material')} aria-label={t('wizard.material')} /></label>
        <label>{t('wizard.version')}<input value={f.version} onChange={set('version')} aria-label={t('wizard.version')} /></label>
      </section>
      <section className="section form">
        <h3>{t('tab.chassis')}</h3>
        <label>{t('wizard.chassis')}{pick('chassis', lists.chassis, false)}</label>
        <label>{t('wizard.wheels')}{pick('wheels', lists.wheels, true)}<small className="muted">{t('wizard.wheelsHint')}</small></label>
        <label>{t('wizard.controller')}{pick('controller', lists.controllers, true)}</label>
        {lists.navi && (
          <label>{t('wizard.navigation')}
            <select value={f.navigation} onChange={set('navigation')} aria-label={t('wizard.navigation')}>
              <option value="">{t('wizard.none')}</option>
              {lists.navi.variants.filter((v) => !v.empty).map((v) => <option key={v.key} value={v.key}>{v.desc && v.desc !== v.key ? `${v.key} — ${v.desc}` : v.key}</option>)}
            </select>
            {f.navigation && <small className="muted">{t('wizard.later')}</small>}
          </label>
        )}
      </section>
      {error && <p className="error-line">{error}</p>}
      <div className="actions">
        <button className="primary" onClick={create}>{t('wizard.create')}</button>
        <button className="ghost" onClick={() => setCreating(false)}>{t('wizard.cancel')}</button>
      </div>
    </main>
  );
}
