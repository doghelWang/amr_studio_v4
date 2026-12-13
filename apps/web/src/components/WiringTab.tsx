/** Screen 接线 (wiring): buses and links, new connections, and the interface matrix with in-place parameter edits. */
import { useMemo, useState } from 'react';
import {
  buses, compatiblePorts, findModule, ifaceValue, interfacesOf, link, links, mainTypeOf, modules, nameOf, portLabel, portRows, setAttr,
  unlink, type Port, type Scalar,
} from '@amr/core';
import { useT } from '../i18n';
import { idOf, useStore } from '../store';
import { InlineField } from './InlineField';
import { WiringGraph } from './WiringGraph';

const BUS_TYPES = new Set(['CAN', 'RS485', 'RS422', 'ETH']);
const show = (v: unknown) => (v === undefined || v === '' ? '—' : String(v));

function Connect() {
  const t = useT();
  const { project, rev, edit, notify } = useStore();
  const [a, setA] = useState('');
  const [ap, setAp] = useState('');
  const [b, setB] = useState('');
  const [bp, setBp] = useState('');
  const mods = useMemo(() => (project ? modules(project).filter((m) => interfacesOf(m.comp).length) : []), [project, rev]); // eslint-disable-line react-hooks/exhaustive-deps
  const ma = mods.find((m) => idOf(m) === a), mb = mods.find((m) => idOf(m) === b);
  const portA = ma && interfacesOf(ma.comp).find((i) => i.interface_uuid === ap);
  // the same compatibility rule the core enforces (complementary I/O, the serial family, the same bus type)
  const fits = (type: string) => !!portA && compatiblePorts(portA.type, type);
  const targets = mb && portA ? interfacesOf(mb.comp).filter((i) => fits(i.type)) : [];
  const candidates = portA ? mods.filter((m) => m !== ma && interfacesOf(m.comp).some((i) => fits(i.type))) : [];

  const onConnect = () => {
    const err = edit((p) => link(p, ap, bp));
    if (err) notify('error', err);
    else { notify('ok', t('wir.connected')); setBp(''); }
  };
  return (
    <div className="connect">
      <b>{t('wir.new')}</b>
      <select value={a} onChange={(e) => { setA(e.target.value); setAp(''); setB(''); setBp(''); }} aria-label={t('wir.fromModule')}>
        <option value="">{t('wir.fromModule')}</option>
        {mods.map((m) => <option key={idOf(m)} value={idOf(m)}>{nameOf(m.comp)}</option>)}
      </select>
      <select value={ap} disabled={!ma} onChange={(e) => { setAp(e.target.value); setB(''); setBp(''); }} aria-label={t('wir.fromPort')}>
        <option value="">{t('wir.port')}</option>
        {ma && interfacesOf(ma.comp).map((i) => <option key={i.interface_uuid} value={i.interface_uuid}>{i.key} ({i.type}){i.linked_interface_uuid.length ? ` · ${t('wir.inUse')}` : ''}</option>)}
      </select>
      <span>↔</span>
      <select value={b} disabled={!portA} onChange={(e) => { setB(e.target.value); setBp(''); }} aria-label={t('wir.toModule')}>
        <option value="">{portA && !candidates.length ? t('wir.noTarget', { type: portA.type }) : t('wir.toModule')}</option>
        {candidates.map((m) => <option key={idOf(m)} value={idOf(m)}>{nameOf(m.comp)}</option>)}
      </select>
      <select value={bp} disabled={!mb} onChange={(e) => setBp(e.target.value)} aria-label={t('wir.toPort')}>
        <option value="">{t('wir.port')}</option>
        {targets.map((i) => <option key={i.interface_uuid} value={i.interface_uuid}>{i.key} ({i.type}){i.linked_interface_uuid.length ? ` · ${t('wir.inUse')}` : ''}</option>)}
      </select>
      <button className="primary" disabled={!ap || !bp} onClick={onConnect}>{t('wir.connect')}</button>
    </div>
  );
}

function Buses() {
  const t = useT();
  const { project, rev, edit, select, report } = useStore();
  const data = useMemo(() => {
    if (!project) return null;
    const all = links(project);
    const busList = buses(project).filter((x) => BUS_TYPES.has(x.type)).map((bus) => {
      const head = bus.ports.find((pt) => mainTypeOf(pt.module.comp) === 'mainCPU') ?? bus.ports[0];
      return { type: bus.type, head, ports: [head, ...bus.ports.filter((x) => x !== head)] };
    }).sort((x, y) => x.type.localeCompare(y.type) || portLabel(x.head).localeCompare(portLabel(y.head)));
    const p2p = all.filter((l) => !BUS_TYPES.has(l.a.iface.type));
    return { busList, p2p, all };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project, rev]);
  if (!project || !data) return null;
  const flagged = new Set((report?.findings ?? []).filter((f) => f.level !== 'info' && f.path?.startsWith('if/')).map((f) => `${f.module}|${f.path!.split('/')[1]}`));
  const disconnect = (pt: Port) => edit((p) => { for (const u of [...pt.iface.linked_interface_uuid]) unlink(p, pt.iface.interface_uuid, u); });
  const cols = (type: string) => (type === 'CAN' ? ['nodeId', 'baudrate', 'protocol', 'resistor'] : type === 'ETH' ? ['ip', 'port', 'speed'] : ['baudrate', 'protocol', 'dataBits', 'stopBits']);
  return (
    <>
      {data.all.length === 0 && <p className="empty">{t('wir.none')}</p>}
      {data.busList.map((bus) => (
        <section key={bus.head.iface.interface_uuid} className="bus">
          <h3><span className="tag">{bus.type}</span> {portLabel(bus.head)} <span className="muted">· {t('wir.ports', { n: bus.ports.length })}</span></h3>
          <table>
            <thead><tr><th>{t('wir.port.col')}</th>{cols(bus.type).map((c) => <th key={c}>{c}</th>)}<th /></tr></thead>
            <tbody>
              {bus.ports.map((pt) => (
                <tr key={pt.iface.interface_uuid} className={flagged.has(`${nameOf(pt.module.comp)}|${pt.iface.key}`) ? 'bad' : ''}>
                  <td><button className="link" onClick={() => select(idOf(pt.module), 'properties')}>{nameOf(pt.module.comp)}</button>.{pt.iface.key}</td>
                  {cols(bus.type).map((c) => <td key={c}>{show(ifaceValue(pt.iface, c))}</td>)}
                  <td className="right">{pt !== bus.head && <button className="ghost danger" onClick={() => disconnect(pt)}>{t('wir.disconnect')}</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
      {data.p2p.length > 0 && (
        <section className="bus">
          <h3>{t('wir.p2p')} <span className="muted">· {t('wir.links', { n: data.p2p.length })}</span></h3>
          <table>
            <thead><tr><th>{t('wir.from')}</th><th>{t('wir.type')}</th><th>{t('wir.to')}</th><th>{t('wir.type')}</th><th /></tr></thead>
            <tbody>
              {data.p2p.map((l) => (
                <tr key={`${l.a.iface.interface_uuid}|${l.b.iface.interface_uuid}`} className={l.reciprocal ? '' : 'bad'}>
                  <td><button className="link" onClick={() => select(idOf(l.a.module), 'properties')}>{nameOf(l.a.module.comp)}</button>.{l.a.iface.key}</td>
                  <td>{l.a.iface.type}</td>
                  <td><button className="link" onClick={() => select(idOf(l.b.module), 'properties')}>{nameOf(l.b.module.comp)}</button>.{l.b.iface.key}</td>
                  <td>{l.b.iface.type}{!l.reciprocal && ` · ${t('wir.oneEnd')}`}</td>
                  <td className="right"><button className="ghost danger" onClick={() => edit((p) => unlink(p, l.a.iface.interface_uuid, l.b.iface.interface_uuid))}>{t('wir.disconnect')}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </>
  );
}

/** v4's electrical interface matrix: every port, its state and its parameters, editable in place. */
function Matrix() {
  const t = useT();
  const { project, rev, edit, select, notify, report } = useStore();
  const [q, setQ] = useState('');
  const [onlyLinked, setOnlyLinked] = useState(false);
  const all = useMemo(() => (project ? portRows(project) : []), [project, rev]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!project) return null;
  const s = q.trim().toLowerCase();
  const shown = all.filter((r) => (!onlyLinked || r.linked.length) && (!s || `${nameOf(r.module.comp)}.${r.key} ${r.type}`.toLowerCase().includes(s)));
  const flagged = new Set((report?.findings ?? []).filter((f) => f.level !== 'info' && f.path?.startsWith('if/')).map((f) => `${f.module}|${f.path}`));
  const commit = (moduleId: string, path: string) => (v: Scalar) => {
    const err = edit((p) => setAttr(p, findModule(p, moduleId)!, path, v));
    if (err) notify('error', err);
    return err;
  };
  return (
    <>
      <div className="connect">
        <input className="search" placeholder={t('wir.m.filter')} aria-label={t('wir.m.filter')} value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="check"><input type="checkbox" checked={onlyLinked} onChange={(e) => setOnlyLinked(e.target.checked)} /> {t('wir.m.onlyLinked')}</label>
        <span className="muted">{t('wir.m.count', { n: shown.length, total: all.length })}</span>
      </div>
      <table className="matrix">
        <thead><tr><th>{t('wir.m.module')}</th><th>{t('wir.m.port')}</th><th>{t('wir.m.type')}</th><th>{t('wir.m.linked')}</th><th>{t('wir.m.params')}</th></tr></thead>
        <tbody>
          {shown.map((r) => (
            <tr key={`${idOf(r.module)}|${r.key}`}>
              <td><button className="link" onClick={() => select(idOf(r.module), 'properties')}>{nameOf(r.module.comp)}</button></td>
              <td><code>{r.key}</code></td>
              <td><span className="tag">{r.type}</span></td>
              <td>{r.linked.length ? r.linked.join(', ') : <span className="muted">{t('wir.m.idle')}</span>}</td>
              <td className="params">
                {r.params.filter((x) => !x.hidden).map((x) => (
                  <label key={x.path} className={flagged.has(`${nameOf(r.module.comp)}|${x.path}`) ? 'bad' : ''} title={x.desc || x.key}>
                    <span>{x.key}</span>
                    {x.options?.length ? (
                      <select value={String(x.value)} aria-label={`${nameOf(r.module.comp)}.${r.key} ${x.key}`} onChange={(e) => commit(idOf(r.module), x.path)(e.target.value)}>
                        {!x.options.some((o) => o.key === x.value) && <option value={String(x.value)}>{String(x.value)}</option>}
                        {x.options.map((o) => <option key={o.key} value={o.key}>{o.key}</option>)}
                      </select>
                    ) : (
                      <InlineField value={x.value} numeric={typeof x.value === 'number'} unit={x.unit} label={`${nameOf(r.module.comp)}.${r.key} ${x.key}`} onCommit={commit(idOf(r.module), x.path)} />
                    )}
                  </label>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

export function WiringTab() {
  const t = useT();
  const uiMode = useStore((s) => s.uiMode);
  const [view, setView] = useState<'graph' | 'buses' | 'matrix'>(() => (uiMode === 'cockpit' ? 'graph' : 'buses'));
  return (
    <div className="wiring">
      <div className="seg" role="tablist">
        <button role="tab" aria-selected={view === 'graph'} className={view === 'graph' ? 'on' : ''} onClick={() => setView('graph')}>{t('wir.view.graph')}</button>
        <button role="tab" aria-selected={view === 'buses'} className={view === 'buses' ? 'on' : ''} onClick={() => setView('buses')}>{t('wir.view.buses')}</button>
        <button role="tab" aria-selected={view === 'matrix'} className={view === 'matrix' ? 'on' : ''} onClick={() => setView('matrix')}>{t('wir.view.matrix')}</button>
      </div>
      {view === 'graph' ? (
        <>
          <Connect />
          <WiringGraph />
        </>
      ) : (
        <>
          <Connect />
          {view === 'buses' ? (
            <>
              <WiringGraph compact />
              <Buses />
            </>
          ) : (
            <Matrix />
          )}
        </>
      )}
    </div>
  );
}
