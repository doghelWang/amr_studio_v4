/** Independent chassis performance estimator panel: enter mass/payload, preview derived limits, and apply in one click. */
import { useEffect, useMemo, useState } from 'react';
import {
  applyOps, buildPerformanceOps, DEFAULT_ASSUMPTIONS, estimateChassisPerformance, extractDynamicsInputs,
  type DynamicsAssumptions, type MissingField,
} from '@amr/core';
import { useT, type Key } from '../i18n';
import { useStore } from '../store';

const parseNum = (s: string): number | undefined => {
  const t = s.trim();
  if (!t) return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
};

export function PerformanceCalculator() {
  const t = useT();
  const { project, rev, edit, notify } = useStore();
  const base = useMemo(() => (project ? extractDynamicsInputs(project) : null), [project, rev]); // eslint-disable-line react-hooks/exhaustive-deps

  const [selfWeight, setSelfWeight] = useState('');
  const [loadWeight, setLoadWeight] = useState('');
  const [climbingAngle, setClimbingAngle] = useState('');
  const [motorTorque, setMotorTorque] = useState('');
  const [friction, setFriction] = useState(String(DEFAULT_ASSUMPTIONS.friction));
  const [efficiency, setEfficiency] = useState(String(DEFAULT_ASSUMPTIONS.transmissionEfficiency));
  const [cargoFriction, setCargoFriction] = useState(String(DEFAULT_ASSUMPTIONS.cargoFriction));
  const [usePeak, setUsePeak] = useState(DEFAULT_ASSUMPTIONS.usePeakTorque);
  const [deselected, setDeselected] = useState<Set<string>>(() => new Set());
  const [showMethod, setShowMethod] = useState(false);

  // Sync mass inputs whenever a different model loads OR model weights change (e.g. Undo / manual edit)
  const syncKey = `${base?.chassisName ?? ''}|${base?.selfWeightKg ?? ''}|${base?.loadWeightKg ?? ''}|${base?.climbingAngleDeg ?? ''}`;
  useEffect(() => {
    if (!base) return;
    setSelfWeight(base.selfWeightKg !== undefined ? String(base.selfWeightKg) : '');
    setLoadWeight(base.loadWeightKg !== undefined ? String(base.loadWeightKg) : '');
    setClimbingAngle(String(base.climbingAngleDeg));
  }, [syncKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const chassisKey = base?.chassisName ?? '';
  useEffect(() => {
    setMotorTorque('');
    setDeselected(new Set());
  }, [chassisKey]);

  const estimate = useMemo(() => {
    if (!project) return null;
    const assumptions: Partial<DynamicsAssumptions> = { usePeakTorque: usePeak };
    const f = parseNum(friction);
    if (f !== undefined && f > 0 && f <= 1.5) assumptions.friction = f;
    const eta = parseNum(efficiency);
    if (eta !== undefined && eta > 0 && eta <= 1) assumptions.transmissionEfficiency = eta;
    const cf = parseNum(cargoFriction);
    if (cf !== undefined && cf > 0 && cf <= 1.5) assumptions.cargoFriction = cf;
    return estimateChassisPerformance(project, {
      selfWeightKg: parseNum(selfWeight),
      loadWeightKg: parseNum(loadWeight),
      climbingAngleDeg: parseNum(climbingAngle),
      motorTorqueNm: parseNum(motorTorque),
    }, assumptions);
  }, [project, rev, selfWeight, loadWeight, climbingAngle, motorTorque, friction, efficiency, cargoFriction, usePeak]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!project || !base || !estimate) return null;

  const selectedIds = new Set(estimate.items.map((x) => x.id).filter((id) => !deselected.has(id)));
  const toggle = (id: string) => setDeselected((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const toggleAll = (checked: boolean) => setDeselected(checked ? new Set() : new Set(estimate.items.map((x) => x.id)));

  const onApply = () => {
    const ops = buildPerformanceOps(project, estimate, selectedIds, { writeWeights: true });
    if (ops.length === 0) return notify('ok', t('perf.noChange'));
    const err = edit((p) => { applyOps(p, ops); });
    if (err) return notify('error', err);
    notify('ok', t('perf.applied', { n: ops.length }));
  };

  const missingLabel = (m: MissingField) => t(`perf.miss.${m}` as Key);
  const needsTorque = base.missing.includes('motorTorque');

  return (
    <details className="section perf">
      <summary>{t('perf.title')} <span className="muted">{t('perf.badge', { n: estimate.items.length })}</span></summary>
      <div className="perf-body">
        <p className="muted small perf-lead">
          <span>{t('perf.hint')}</span>
          <button type="button" className="link" onClick={() => setShowMethod((v) => !v)}>
            {t(showMethod ? 'perf.hideMethod' : 'perf.showMethod')}
          </button>
        </p>

        {showMethod && (
          <section className="perf-method" aria-label={t('perf.methodTitle')}>
            <div className="perf-method-head">
              <h4>{t('perf.methodTitle')}</h4>
              <button type="button" className="link" onClick={() => setShowMethod(false)}>{t('perf.hideMethod')}</button>
            </div>
            <p className="muted small">{t('perf.methodIntro')}</p>
            <ul className="perf-rules">
              <li><b>{t('perf.mSpeedTitle')}</b> — {t('perf.mSpeedBody')}</li>
              <li><b>{t('perf.mLinTitle')}</b> — {t('perf.mLinBody')}</li>
              <li><b>{t('perf.mRotTitle')}</b> — {t('perf.mRotBody')}</li>
              <li><b>{t('perf.mUnitTitle')}</b> — {t('perf.mUnitBody')}</li>
            </ul>
            <h5>{t('perf.mLiveTitle')}</h5>
            <dl className="perf-facts">
              <dt>{t('perf.fMass')}</dt>
              <dd>{estimate.summary.selfWeightKg ?? '—'} / {estimate.summary.loadWeightKg ?? '—'} / {estimate.summary.totalWeightKg ?? '—'} {t('perf.unitKg')}</dd>
              <dt>{t('perf.fWheels')}</dt>
              <dd>{t('perf.fWheelsVal', { n: estimate.summary.drivenWheels, r: estimate.summary.minWheelRadiusMm ?? '—', lever: estimate.summary.effectiveLeverMm ?? '—', outer: estimate.summary.outerRadiusMm ?? '—' })}</dd>
              <dt>{t('perf.fSpeed')}</dt>
              <dd>{estimate.summary.theoreticalSpeedMmS !== undefined ? `${estimate.summary.theoreticalSpeedMmS} mm/s` : '—'}</dd>
              <dt>{t('perf.fForce')}</dt>
              <dd>{t('perf.fForceVal', { drive: estimate.summary.driveForceN ?? '—', idle: estimate.summary.gripForceIdleN ?? '—', full: estimate.summary.gripForceFullN ?? '—' })}</dd>
              <dt>{t('perf.fInertia')}</dt>
              <dd>{estimate.summary.inertiaIdleKgM2 ?? '—'} / {estimate.summary.inertiaFullKgM2 ?? '—'} {t('perf.unitInertia')}</dd>
            </dl>
            {estimate.items.length > 0 && (
              <>
                <h5>{t('perf.mStepsTitle')}</h5>
                <table className="perf-table perf-steps">
                  <thead>
                    <tr>
                      <th>{t('perf.colParam')}</th>
                      <th>{t('perf.colFormula')}</th>
                      <th>{t('perf.colRecommended')}</th>
                      <th>{t('perf.colLimiter')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {estimate.items.map((x) => (
                      <tr key={x.id}>
                        <td>{x.desc}</td>
                        <td><code>{x.formula}</code></td>
                        <td className="num"><b>{x.recommended}</b>{x.unit ? ` ${x.unit}` : ''}</td>
                        <td className="muted small">{t(`perf.lim.${x.limiter}` as Key)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </section>
        )}

        <div className="perf-grid">
          <label>
            <span>{t('perf.selfWeight')}</span>
            <span className="inline"><input type="text" inputMode="decimal" className="num" value={selfWeight} onChange={(e) => setSelfWeight(e.target.value)} aria-label={t('perf.selfWeight')} /><span className="unit">{t('perf.unitKg')}</span></span>
          </label>
          <label>
            <span>{t('perf.loadWeight')}</span>
            <span className="inline"><input type="text" inputMode="decimal" className="num" value={loadWeight} onChange={(e) => setLoadWeight(e.target.value)} aria-label={t('perf.loadWeight')} /><span className="unit">{t('perf.unitKg')}</span></span>
          </label>
          <label>
            <span>{t('perf.climbingAngle')}</span>
            <span className="inline"><input type="text" inputMode="decimal" className="num" value={climbingAngle} onChange={(e) => setClimbingAngle(e.target.value)} aria-label={t('perf.climbingAngle')} /><span className="unit">{t('perf.unitDeg')}</span></span>
          </label>
          <label className={needsTorque && !parseNum(motorTorque) ? 'warn' : ''}>
            <span>{t('perf.motorTorque')}</span>
            <span className="inline"><input type="text" inputMode="decimal" className="num" value={motorTorque} placeholder={needsTorque ? t('perf.torquePlaceholder') : ''} onChange={(e) => setMotorTorque(e.target.value)} aria-label={t('perf.motorTorque')} /><span className="unit">{t('perf.unitNm')}</span></span>
          </label>
        </div>

        <details className="perf-adv">
          <summary>{t('perf.assumptions')}</summary>
          <div className="perf-grid">
            <label>
              <span>{t('perf.friction')}</span>
              <span className="inline"><input type="text" inputMode="decimal" className="num" value={friction} onChange={(e) => setFriction(e.target.value)} aria-label={t('perf.friction')} /></span>
            </label>
            <label>
              <span>{t('perf.cargoFriction')}</span>
              <span className="inline"><input type="text" inputMode="decimal" className="num" value={cargoFriction} onChange={(e) => setCargoFriction(e.target.value)} aria-label={t('perf.cargoFriction')} /></span>
            </label>
            <label>
              <span>{t('perf.efficiency')}</span>
              <span className="inline"><input type="text" inputMode="decimal" className="num" value={efficiency} onChange={(e) => setEfficiency(e.target.value)} aria-label={t('perf.efficiency')} /></span>
            </label>
            <label className="check">
              <input type="checkbox" checked={usePeak} onChange={(e) => setUsePeak(e.target.checked)} />
              <span>{t('perf.usePeak')}</span>
            </label>
          </div>
        </details>

        {estimate.missing.length > 0 && (
          <p className="perf-missing">{t('perf.missingLead', { list: estimate.missing.map(missingLabel).join(' / ') })}</p>
        )}

        {estimate.items.length > 0 ? (
          <>
            <table className="perf-table">
              <thead>
                <tr>
                  <th><input type="checkbox" checked={selectedIds.size === estimate.items.length} onChange={(e) => toggleAll(e.target.checked)} aria-label={t('perf.selectAll')} /></th>
                  <th>{t('perf.colParam')}</th>
                  <th>{t('perf.colCurrent')}</th>
                  <th>{t('perf.colRecommended')}</th>
                  <th>{t('perf.colLimiter')}</th>
                </tr>
              </thead>
              <tbody>
                {estimate.items.map((x) => (
                  <tr key={x.id}>
                    <td><input type="checkbox" checked={selectedIds.has(x.id)} onChange={() => toggle(x.id)} aria-label={x.desc} /></td>
                    <td title={x.path}>{x.desc}</td>
                    <td className="num muted">{x.current !== undefined ? `${x.current}${x.unit ? ` ${x.unit}` : ''}` : '—'}</td>
                    <td className="num"><b>{x.recommended}</b>{x.unit ? ` ${x.unit}` : ''}{x.clamped ? ` (${t('perf.clamped')})` : ''}</td>
                    <td className="muted small" title={x.formula}>{t(`perf.lim.${x.limiter}` as Key)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="perf-actions">
              <button className="primary" disabled={selectedIds.size === 0} onClick={onApply}>{t('perf.apply', { n: selectedIds.size })}</button>
              <span className="muted small">{t('perf.undoHint')}</span>
            </div>
          </>
        ) : (
          <p className="muted">{t('perf.empty')}</p>
        )}
      </div>
    </details>
  );
}
