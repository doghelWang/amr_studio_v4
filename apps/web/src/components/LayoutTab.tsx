/** Screen 布局 (layout): top / side / front views from real shapes and poses, lidar fields of view, non-overlapping labels. */
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { layoutItems, type LayoutItem } from '@amr/core';
import { typeLabel, useT } from '../i18n';
import { idOf, useStore } from '../store';

const Scene3D = lazy(() => import('./Scene3D').then((m) => ({ default: m.Scene3D })));

type View = 'top' | 'side' | 'front' | '3d';
const rad = (d: number) => (d * Math.PI) / 180;

/** Screen axes per view: (u right, v up) from vehicle (x forward, y left, z up). */
const AXES: Record<Exclude<View, '3d'>, { u: (x: number, y: number, z: number) => number; v: (x: number, y: number, z: number) => number }> = {
  top: { u: (x) => x, v: (_x, y) => y },
  side: { u: (x) => x, v: (_x, _y, z) => z },
  // seen from in front of the vehicle: its left side (+y) is on the viewer's right
  front: { u: (_x, y) => y, v: (_x, _y, z) => z },
};

/** Outline of a module in one view, centred on its pose (the model gives no other reference point). */
function outline(it: LayoutItem, view: Exclude<View, '3d'>): { kind: 'rect' | 'circle'; cx: number; cy: number; a?: number; b?: number; r?: number; rot?: number } | null {
  const ax = AXES[view];
  const { x, y, z, yaw } = it.pose;
  const cx = ax.u(x, y, z), cy = ax.v(x, y, z);
  const s = it.shape;
  if (!s) return null;
  if (s.kind === 'sphere' || (s.kind === 'cylinder' && view === 'top')) return { kind: 'circle', cx, cy, r: s.l / 2 };
  if (view === 'top') return { kind: 'rect', cx, cy, a: s.l, b: s.w, rot: yaw };
  // side and front views: the outline seen across, ignoring yaw beyond swapping length and width
  const turned = Math.abs(Math.sin(rad(yaw))) > 0.7;
  const along = view === 'side' ? (turned ? s.w : s.l) : (turned ? s.l : s.w);
  return { kind: 'rect', cx, cy, a: along, b: s.h, rot: 0 };
}

function wedge(cx: number, cy: number, r: number, from: number, to: number): string {
  // a full turn: two half arcs (an arc whose ends coincide draws nothing)
  if (Math.abs(to - from) >= 359.9) return `M ${cx - r} ${cy} A ${r} ${r} 0 1 1 ${cx + r} ${cy} A ${r} ${r} 0 1 1 ${cx - r} ${cy} Z`;
  const a0 = rad(from), a1 = rad(to);
  const large = Math.abs(to - from) > 180 ? 1 : 0;
  const p0 = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)], p1 = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)];
  return `M ${cx} ${cy} L ${p0[0]} ${p0[1]} A ${r} ${r} 0 ${large} 1 ${p1[0]} ${p1[1]} Z`;
}

interface Placed { id: string; x: number; y: number; anchor: 'start' | 'middle' | 'end'; leader?: [number, number, number, number] }
/**
 * Label positions that do not overlap each other (in model units, v up). Each label tries spots around its module,
 * most important modules first (the selected one, then sensors, then the rest by size); a label with no free spot is
 * left out (its name stays in the tooltip).
 */
function placeLabels(items: LayoutItem[], view: Exclude<View, '3d'>, font: number, selected: string | null): Placed[] {
  const ax = AXES[view];
  const taken: { x0: number; x1: number; y0: number; y1: number }[] = [];
  const hit = (b: (typeof taken)[number]) => taken.some((t) => b.x0 < t.x1 && b.x1 > t.x0 && b.y0 < t.y1 && b.y1 > t.y0);
  const rank = (it: LayoutItem) => (idOf(it.module) === selected ? 0 : it.type === 'sensor' ? 1 : 2);
  const size = (it: LayoutItem) => (it.shape ? Math.max(it.shape.l, it.shape.w, it.shape.h) : 0);
  const order = items.filter((it) => it.type !== 'chassis').sort((a, b) => rank(a) - rank(b) || size(b) - size(a));
  // module outlines are obstacles too (the vehicle body is not: labels sit inside it), so a label never covers a part
  const boxOf = (it: LayoutItem) => {
    const o = outline(it, view);
    if (!o) return null;
    if (o.kind === 'circle') return { x0: o.cx - o.r!, x1: o.cx + o.r!, y0: o.cy - o.r!, y1: o.cy + o.r!, id: idOf(it.module) };
    const c = Math.abs(Math.cos(rad(o.rot ?? 0))), sn = Math.abs(Math.sin(rad(o.rot ?? 0)));
    const hw = (o.a! * c + o.b! * sn) / 2, hh = (o.a! * sn + o.b! * c) / 2;
    return { x0: o.cx - hw, x1: o.cx + hw, y0: o.cy - hh, y1: o.cy + hh, id: idOf(it.module) };
  };
  const shapes = order.map(boxOf).filter((b): b is NonNullable<ReturnType<typeof boxOf>> => !!b);
  const covers = (b: (typeof taken)[number], self: string) => shapes.some((t) => t.id !== self && b.x0 < t.x1 && b.x1 > t.x0 && b.y0 < t.y1 && b.y1 > t.y0);
  const out: Placed[] = [];
  for (const it of order) {
    const o = outline(it, view);
    const cx = o?.cx ?? ax.u(it.pose.x, it.pose.y, it.pose.z), cy = o?.cy ?? ax.v(it.pose.x, it.pose.y, it.pose.z);
    const r = o ? (o.r ?? Math.max(o.a ?? 0, o.b ?? 0) / 2) : font * 0.4;
    const w = it.name.length * font * 0.58, h = font * 1.15, gap = font * 0.35;
    // first ring: right next to the module; further rings: pulled out, with a leader line back to it
    const ring = (d: number): [number, number, Placed['anchor']][] => [
      [cx, cy + r + d, 'middle'], [cx, cy - r - d - h, 'middle'], [cx + r + d, cy - h / 2, 'start'], [cx - r - d, cy - h / 2, 'end'],
      [cx + r + d, cy + r + d * 0.6, 'start'], [cx - r - d, cy + r + d * 0.6, 'end'], [cx + r + d, cy - r - d * 0.6 - h, 'start'], [cx - r - d, cy - r - d * 0.6 - h, 'end'],
    ];
    const spots = [...ring(gap).map((x) => [...x, false] as const), ...[2.5, 4.5, 7].flatMap((k) => ring(gap + h * k).map((x) => [...x, true] as const))];
    for (const [x, y, anchor, far] of spots) {
      const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
      const box = { x0, x1: x0 + w, y0: y, y1: y + h };
      if (hit(box) || covers(box, idOf(it.module))) continue;
      taken.push(box);
      // a leader line from the module's edge to the label's nearest edge point
      const lx = x, ly = y + h / 2;
      const dx = lx - cx, dy = ly - cy, len = Math.hypot(dx, dy) || 1;
      out.push({ id: idOf(it.module), x, y: y + h * 0.15, anchor, ...(far ? { leader: [cx + (dx / len) * r, cy + (dy / len) * r, lx, y < cy ? y + h : y] as [number, number, number, number] } : {}) });
      break;
    }
  }
  return out;
}

function Plan({ items, view, showLabels, showFov, selected, onPick, onOpen }: {
  items: LayoutItem[]; view: Exclude<View, '3d'>; showLabels: boolean; showFov: boolean; selected: string | null; onPick: (id: string) => void; onOpen: (id: string) => void;
}) {
  const t = useT();
  const svg = useRef<SVGSVGElement>(null);
  // fit to the modules' outlines (fields of view reach metres out and would make the vehicle a dot)
  const fit = useMemo(() => {
    let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
    for (const it of items) {
      const o = outline(it, view);
      const ax = AXES[view];
      const cu = o?.cx ?? ax.u(it.pose.x, it.pose.y, it.pose.z), cv = o?.cy ?? ax.v(it.pose.x, it.pose.y, it.pose.z);
      const ext = o ? (o.r ?? Math.max(o.a ?? 0, o.b ?? 0) / 2) : 20;
      minU = Math.min(minU, cu - ext); maxU = Math.max(maxU, cu + ext); minV = Math.min(minV, cv - ext); maxV = Math.max(maxV, cv + ext);
    }
    if (!Number.isFinite(minU)) return { x: -500, y: -500, w: 1000, h: 1000 };
    const pad = Math.max(maxU - minU, maxV - minV) * 0.12 + 40;
    return { x: minU - pad, y: -(maxV + pad), w: maxU - minU + 2 * pad, h: maxV - minV + 2 * pad };
  }, [items, view]);
  const fitBox = fit;
  const [box, setBox] = useState(fit);
  useEffect(() => setBox(fit), [fit]);
  const drag = useRef<{ x: number; y: number; box: typeof box } | null>(null);

  const onWheel = (e: React.WheelEvent) => {
    const el = svg.current!;
    const r = el.getBoundingClientRect();
    const k = e.deltaY > 0 ? 1.15 : 1 / 1.15;
    const px = box.x + ((e.clientX - r.left) / r.width) * box.w, py = box.y + ((e.clientY - r.top) / r.height) * box.h;
    setBox({ x: px - (px - box.x) * k, y: py - (py - box.y) * k, w: box.w * k, h: box.h * k });
  };
  const scale = box.w / (svg.current?.clientWidth || 800); // mm per screen pixel
  const stroke = scale * 1.2;
  const font = scale * 12.5;
  const ax = AXES[view];
  const labels = useMemo(() => (showLabels ? new Map(placeLabels(items, view, font, selected).map((l) => [l.id, l])) : new Map<string, Placed>()), [items, view, font, selected, showLabels]);

  return (
    <div className="plan">
      <button className="ghost fit" onClick={() => setBox(fit)}>{t('lay.fit')}</button>
      <svg
        ref={svg} viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(`lay.${view}`)}
        onWheel={onWheel}
        onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, box }; (e.target as Element).setPointerCapture?.(e.pointerId); }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || !svg.current) return;
          const k = d.box.w / svg.current.clientWidth;
          setBox({ ...d.box, x: d.box.x - (e.clientX - d.x) * k, y: d.box.y - (e.clientY - d.y) * k });
        }}
        onPointerUp={() => { drag.current = null; }}
      >
        <g transform="scale(1,-1)">
          {/* axes through the vehicle origin */}
          <line x1={box.x - box.w} x2={box.x + 2 * box.w} y1={0} y2={0} className="axis" strokeWidth={stroke * 0.6} />
          <line y1={-box.y - 2 * box.h} y2={-box.y + box.h} x1={0} x2={0} className="axis" strokeWidth={stroke * 0.6} />
          {view === 'top' && showFov && items.filter((it) => it.fov && it.enabled).map((it) => {
            const f = it.fov!;
            // no stated distance: drawn at a fixed size with a dashed edge, so it is not mistaken for a range
            const known = f.range90 ?? f.range10;
            const r = known ?? Math.max(fitBox.w, fitBox.h) * 0.6;
            const cx = it.pose.x, cy = it.pose.y, yaw = it.pose.yaw;
            return (
              <g key={`fov-${idOf(it.module)}`} className={`fov${known ? '' : ' no-range'}`} strokeWidth={stroke}>
                <path d={wedge(cx, cy, r, yaw + f.start, yaw + f.end)} className="fov-full" />
                {f.usedStart !== undefined && <path d={wedge(cx, cy, r, yaw + f.usedStart, yaw + f.usedEnd!)} className="fov-used" />}
                {f.range10 !== undefined && f.range10 !== r && <path d={wedge(cx, cy, f.range10, yaw + (f.usedStart ?? f.start), yaw + (f.usedEnd ?? f.end))} className="fov-near" strokeWidth={stroke} />}
              </g>
            );
          })}
          {items.map((it) => {
            const id = idOf(it.module);
            const o = outline(it, view);
            const cls = `mod t-${it.type}${selected === id ? ' sel' : ''}${it.enabled ? '' : ' off'}${it.type === 'chassis' ? ' body' : ''}`;
            const cu = ax.u(it.pose.x, it.pose.y, it.pose.z), cv = ax.v(it.pose.x, it.pose.y, it.pose.z);
            return (
              <g key={id} className={cls} onClick={(e) => { e.stopPropagation(); onPick(id); }} onDoubleClick={() => onOpen(id)}>
                <title>{`${it.name} · ${it.type}/${it.subType} · (${Math.round(it.pose.x)}, ${Math.round(it.pose.y)}, ${Math.round(it.pose.z)}) mm`}</title>
                {o?.kind === 'circle' && <circle cx={o.cx} cy={o.cy} r={o.r} strokeWidth={stroke} />}
                {o?.kind === 'rect' && <rect x={o.cx - o.a! / 2} y={o.cy - o.b! / 2} width={o.a} height={o.b} strokeWidth={stroke} transform={o.rot ? `rotate(${o.rot} ${o.cx} ${o.cy})` : undefined} />}
                {!o && <circle cx={cu} cy={cv} r={stroke * 4} strokeWidth={stroke} />}
                {view === 'top' && it.fov && <line x1={cu} y1={cv} x2={cu + Math.cos(rad(it.pose.yaw)) * stroke * 25} y2={cv + Math.sin(rad(it.pose.yaw)) * stroke * 25} className="heading" strokeWidth={stroke * 1.5} />}
              </g>
            );
          })}
          {/* labels last, above every outline */}
          <g className="labels">
            {items.filter((it) => labels.has(idOf(it.module))).map((it) => {
              const l = labels.get(idOf(it.module))!;
              return (
                <g key={l.id}>
                  {l.leader && <line x1={l.leader[0]} y1={l.leader[1]} x2={l.leader[2]} y2={l.leader[3]} className="leader" />}
                  <text x={l.x} y={-l.y} fontSize={font} transform="scale(1,-1)" textAnchor={l.anchor} className={selected === l.id ? 'sel' : ''}>{it.name}</text>
                </g>
              );
            })}
          </g>
        </g>
      </svg>
    </div>
  );
}

export function LayoutTab() {
  const t = useT();
  const { project, rev, selected, select } = useStore();
  const [view, setView] = useState<View>('top');
  const [showLabels, setShowLabels] = useState(true);
  const [showFov, setShowFov] = useState(true);
  const items = useMemo(() => (project ? layoutItems(project) : []), [project, rev]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!project) return null;
  const drawn = items.filter((i) => i.placed || i.shape);
  const unplaced = items.filter((i) => !i.placed && i.type !== 'chassis');
  const sel = items.find((i) => idOf(i.module) === selected);

  return (
    <div className="layout">
      <div className="layout-bar">
        <div className="seg" role="tablist">
          {(['top', 'side', 'front', '3d'] as View[]).map((v) => <button key={v} role="tab" aria-selected={view === v} className={view === v ? 'on' : ''} onClick={() => setView(v)}>{t(`lay.${v}`)}</button>)}
        </div>
        <label className="check"><input type="checkbox" checked={showLabels} onChange={(e) => setShowLabels(e.target.checked)} /> {t('lay.labels')}</label>
        {view === 'top' && <label className="check"><input type="checkbox" checked={showFov} onChange={(e) => setShowFov(e.target.checked)} /> {t('lay.fov')}</label>}
        <span className="muted small">{t('lay.hint')}</span>
      </div>
      {drawn.length === 0 ? <p className="empty">{t('lay.none')}</p> : view === '3d' ? (
        <Suspense fallback={<p className="empty">{t('lay.loading3d')}</p>}>
          <Scene3D items={drawn} selected={selected} onPick={(id) => select(id)} onOpen={(id) => select(id, 'properties')} />
        </Suspense>
      ) : (
        <Plan items={drawn} view={view} showLabels={showLabels} showFov={showFov} selected={selected} onPick={(id) => select(id)} onOpen={(id) => select(id, 'properties')} />
      )}
      <div className="layout-info">
        {view === 'top' && (
          <p className="legend"><span className="sw fov-full" /> {t('lay.fov')} <span className="sw fov-used" /> {t('lay.used')} <span className="muted">· {t('lay.range')} {t('lay.range90')} / {t('lay.range10')} · {t('lay.noRangeHint')}</span></p>
        )}
        <p className="muted small">{t('lay.centred')}</p>
        {sel && (
          <p>
            <b>{t('lay.selected')}:</b> {sel.name} <span className="muted">({typeLabel(t, sel.type)})</span> · {t('lay.pose')} x {Math.round(sel.pose.x)}, y {Math.round(sel.pose.y)}, z {Math.round(sel.pose.z)} mm, yaw {Math.round(sel.pose.yaw)}°
            {sel.fov && <> · {t('lay.fov')} {sel.fov.start}° … {sel.fov.end}°{sel.fov.usedStart !== undefined && ` (${sel.fov.usedStart}° … ${sel.fov.usedEnd}°)`}{sel.fov.range90 ? ` · ${sel.fov.range90 / 1000} m` : ` · ${t('lay.noRange')}`}</>}
          </p>
        )}
        {unplaced.length > 0 && <p className="muted small">{t('lay.unplaced', { names: unplaced.map((i) => i.name).join(', ') })}</p>}
      </div>
    </div>
  );
}
