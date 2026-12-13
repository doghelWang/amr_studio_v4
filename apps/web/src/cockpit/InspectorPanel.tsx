/** Cockpit right-side floating inspector: live inline pose bar + module properties, or vehicle chassis & dynamics deck. */
import { useMemo } from 'react';
import { absolutePose, applyOps, findModule, mainTypeOf, nameOf, poseOf, uuidOf, type Scalar } from '@amr/core';
import { ChassisTab } from '../components/ChassisTab';
import { InlineField } from '../components/InlineField';
import { OverviewTab } from '../components/OverviewTab';
import { PropertiesTab } from '../components/PropertiesTab';
import { useT, type Key } from '../i18n';
import { idOf, selectedModule, useStore } from '../store';

const AXES = ['x', 'y', 'z', 'roll', 'pitch', 'yaw'] as const;

export function InspectorPanel({
  mode,
  onMode,
}: {
  mode: 'vehicle' | 'chassis';
  onMode: (m: 'vehicle' | 'chassis') => void;
}) {
  const t = useT();
  const project = useStore((s) => s.project);
  const rev = useStore((s) => s.rev);
  const selected = useStore((s) => s.selected);
  const select = useStore((s) => s.select);
  const edit = useStore((s) => s.edit);
  const notify = useStore((s) => s.notify);
  const mod = useMemo(() => selectedModule({ project, selected }), [project, selected, rev]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!project) return null;

  if (mod) {
    const pose = poseOf(mod.comp);
    const modName = nameOf(mod.comp);
    const parent = pose.parentUuid && pose.parentUuid !== uuidOf(mod.comp) ? findModule(project, pose.parentUuid) : undefined;
    const abs = parent ? absolutePose(project, mod) : undefined;
    const showAbs = Boolean(parent && abs && (mainTypeOf(parent.comp) !== 'chassis' || abs.x !== pose.x || abs.y !== pose.y || abs.z !== pose.z));
    const fmt = (n: number) => String(Math.round(n * 10) / 10);
    const setAxis = (axis: (typeof AXES)[number]) => (v: Scalar) => {
      const s = String(v).trim();
      const n = Number(s);
      if (s === '' || !Number.isFinite(n)) return t('ck.badNumber');
      const err = edit((p) => { applyOps(p, [{ op: 'pose', module: modName, [axis]: n }]); });
      if (err) notify('error', err);
      return err;
    };

    return (
      <div className="ck-insp-body">
        <div className="ck-insp-bar">
          <button className="link" onClick={() => select(null)}>{t('ck.backVehicle')}</button>
          <span className="grow" />
          <span className="ck-tag-mono" title={modName}>{modName}</span>
        </div>

        {pose.hasPose && (
          <section className="ck-pose-strip" aria-label={t('ck.livePose')}>
            <div className="ck-pose-head">
              <span>{t('ck.livePose')}</span>
              <span className="muted small">{t('ck.livePoseHint')}</span>
            </div>
            <div className="ck-pose-grid">
              {AXES.map((ax) => (
                <label key={ax}>
                  <span>{t(`ck.axis.${ax}` as Key)}</span>
                  <InlineField
                    numeric
                    value={pose[ax]}
                    unit={ax === 'roll' || ax === 'pitch' || ax === 'yaw' ? t('perf.unitDeg') : t('ck.unitMm')}
                    label={t(`ck.axis.${ax}` as Key)}
                    onCommit={setAxis(ax)}
                  />
                </label>
              ))}
            </div>
            {showAbs && parent && abs && (
              <div className="ck-pose-rel">
                <button className="link small" onClick={() => select(idOf(parent))}>
                  {t('ck.poseParent', { parent: nameOf(parent.comp) })}
                </button>
                <span className="ck-pose-abs">
                  {t('ck.poseAbs', { x: fmt(abs.x), y: fmt(abs.y), z: fmt(abs.z) })}
                </span>
              </div>
            )}
          </section>
        )}

        <PropertiesTab />
      </div>
    );
  }

  return (
    <div className="ck-insp-body">
      <div className="ck-seg" role="tablist">
        <button role="tab" aria-selected={mode === 'chassis'} className={mode === 'chassis' ? 'on' : ''} onClick={() => onMode('chassis')}>
          {t('tab.chassis')}
        </button>
        <button role="tab" aria-selected={mode === 'vehicle'} className={mode === 'vehicle' ? 'on' : ''} onClick={() => onMode('vehicle')}>
          {t('tab.overview')}
        </button>
      </div>
      {mode === 'chassis' ? <ChassisTab /> : <OverviewTab />}
    </div>
  );
}
