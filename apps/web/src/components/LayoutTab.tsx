/** Screen 布局 (layout): top / side / front views from real shapes and poses, lidar fields of view, non-overlapping labels. */
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { layoutItems, safetyBoxes, type LayoutItem, type SafetyBox } from '@amr/core';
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

/** Outline of a module in one view. Uses boxOffset (asymmetric chassis head/tail offsets & ground-rested height) and circular side profiles for drive wheels. */
function outline(it: LayoutItem, view: Exclude<View, '3d'>): { kind: 'rect' | 'circle'; cx: number; cy: number; a?: number; b?: number; r?: number; rot?: number } | null {
  const ax = AXES[view];
  const { x, y, z, yaw } = it.pose;
  const off = it.boxOffset;
  const px = x + (off?.x ?? 0), py = y + (off?.y ?? 0), pz = z + (off?.z ?? 0);
  const cx = ax.u(px, py, pz);
  const cy = ax.v(px, py, pz);
  const s = it.shape;
  const turned = Math.abs(Math.sin(rad(yaw))) > 0.7;
  if (it.type === 'driveWheel') {
    const r = it.wheelRadius ?? (s ? Math.max(s.l, s.h) / 2 : 0);
    const tread = s ? Math.min(s.w, s.l) : r * 0.5;
    if (r > 0) {
      if (view === 'top') return { kind: 'rect', cx, cy, a: r * 2, b: tread || r * 0.5, rot: yaw };
      const sideOn = (view === 'side' && !turned) || (view === 'front' && turned);
      if (sideOn) return { kind: 'circle', cx, cy, r };
      return { kind: 'rect', cx, cy, a: tread || r * 0.5, b: r * 2, rot: 0 };
    }
  }
  if (!s) return null;
  if (s.kind === 'sphere' || (s.kind === 'cylinder' && view === 'top')) return { kind: 'circle', cx, cy, r: s.l / 2 };
  if (view === 'top') return { kind: 'rect', cx, cy, a: s.l, b: s.w, rot: yaw };
  // side and front views: the outline seen across, ignoring yaw beyond swapping length and width
  const along = view === 'side' ? (turned ? s.w : s.l) : (turned ? s.l : s.w);
  return { kind: 'rect', cx, cy, a: along, b: s.h, rot: 0 };
}

/** The obstacle-avoidance box seen in one view: centre and size along the screen's u / v axes. */
function boxOutline(b: SafetyBox, view: Exclude<View, '3d'>): { cx: number; cy: number; a: number; b: number } {
  const ax = AXES[view];
  const { x, y, z } = b.center;
  const [a, bb] = view === 'top' ? [b.length, b.width] : view === 'side' ? [b.length, b.height] : [b.width, b.height];
  return { cx: ax.u(x, y, z), cy: ax.v(x, y, z), a, b: bb };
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
  const rank = (it: LayoutItem) => (idOf(it.module) === selected ? 0 : it.type === 'sensor' ? 1 : it.type === 'driveWheel' ? 2 : 3);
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
    const cjkUnits = [...it.name].reduce((acc, ch) => acc + (/[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? 1.0 : 0.6), 0);
    const w = cjkUnits * font, h = font * 1.15, gap = font * 0.35;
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

function Plan({ items, boxes, view, resetKey, fitNonce, showLabels, showFov, realFov, selected, onPick, onOpen, onOpenBox }: {
  items: LayoutItem[]; boxes: SafetyBox[]; onOpenBox: () => void; view: Exclude<View, '3d'>; resetKey: string; fitNonce: number; showLabels: boolean; showFov: boolean; realFov: boolean; selected: string | null; onPick: (id: string) => void; onOpen: (id: string) => void;
}) {
  const t = useT();
  const svg = useRef<SVGSVGElement>(null);
  const [svgWidth, setSvgWidth] = useState(800);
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
    // the obstacle-avoidance box surrounds the vehicle, so it must fit too
    for (const b of boxes) {
      const o = boxOutline(b, view);
      minU = Math.min(minU, o.cx - o.a / 2); maxU = Math.max(maxU, o.cx + o.a / 2); minV = Math.min(minV, o.cy - o.b / 2); maxV = Math.max(maxV, o.cy + o.b / 2);
    }
    if (!Number.isFinite(minU)) return { x: -500, y: -500, w: 1000, h: 1000 };
    const pad = Math.max(maxU - minU, maxV - minV) * 0.12 + 40;
    return { x: minU - pad, y: -(maxV + pad), w: maxU - minU + 2 * pad, h: maxV - minV + 2 * pad };
  }, [items, boxes, view]);
  const fitBox = fit;
  const [box, setBox] = useState(fit);
  // Reset zoom/pan only when switching model, switching view, or clicking Fit — never during live pose edits
  useEffect(() => setBox(fit), [resetKey, fitNonce]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const el = svg.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setSvgWidth(el.clientWidth || 800));
    ro.observe(el);
    setSvgWidth(el.clientWidth || 800);
    return () => ro.disconnect();
  }, []);
  const drag = useRef<{ x: number; y: number; box: typeof box } | null>(null);

  const onWheel = (e: React.WheelEvent) => {
    const el = svg.current!;
    const r = el.getBoundingClientRect();
    const k = e.deltaY > 0 ? 1.15 : 1 / 1.15;
    const px = box.x + ((e.clientX - r.left) / r.width) * box.w, py = box.y + ((e.clientY - r.top) / r.height) * box.h;
    setBox({ x: px - (px - box.x) * k, y: py - (py - box.y) * k, w: box.w * k, h: box.h * k });
  };
  const scale = box.w / Math.max(svgWidth, 200); // mm per screen pixel
  const stroke = scale * 1.2;
  const font = scale * 12.5;
  const ax = AXES[view];
  const labels = useMemo(() => (showLabels ? new Map(placeLabels(items, view, font, selected).map((l) => [l.id, l])) : new Map<string, Placed>()), [items, view, font, selected, showLabels]);

  const axisU = view === 'front' ? '+Y' : '+X';
  const axisV = view === 'top' ? '+Y' : '+Z';
  // Paint order: chassis silhouette at the bottom, internal modules next, exterior sensors/buttons, then drive wheels (always visible in side/front), then selected topmost
  const ordered = useMemo(() => {
    const zRank = (it: LayoutItem) => {
      if (idOf(it.module) === selected) return 5;
      if (it.type === 'chassis') return 0;
      if (it.type === 'driveWheel') return 4;
      if (it.type === 'sensor' || it.type === 'button') return 3;
      return 2;
    };
    return [...items].sort((a, b) => zRank(a) - zRank(b));
  }, [items, selected]);

  return (
    <div className={`plan view-${view}`}>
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
          {/* axes through the vehicle origin; in side/front views y=0 is also the z=0 ground plane */}
          <line x1={box.x - box.w} x2={box.x + 2 * box.w} y1={0} y2={0} className={view === 'top' ? 'axis' : 'ground'} strokeWidth={stroke * (view === 'top' ? 0.6 : 1.1)} />
          <line y1={-box.y - 2 * box.h} y2={-box.y + box.h} x1={0} x2={0} className="axis" strokeWidth={stroke * 0.6} />
          <text x={box.x + box.w - font * 2.2} y={-font * 0.5} fontSize={font * 0.85} transform="scale(1,-1)" className="axis-label">{axisU}</text>
          <text x={font * 0.4} y={box.y + font * 1.4} fontSize={font * 0.85} transform="scale(1,-1)" className="axis-label">{axisV}</text>
          {view === 'top' && showFov && items.filter((it) => it.fov && it.enabled).map((it) => {
            const f = it.fov!;
            // Diagram mode scales the FOV ring proportionally to the vehicle so the full 360° coverage and blind spots stay visible;
            // Real mode draws 1:1 physical range90/range10.
            const known = f.range90 ?? f.range10;
            const diagramR = Math.max(fitBox.w, fitBox.h) * 0.56;
            const r = realFov && known ? known : diagramR;
            const rNear = realFov && f.range10 && f.range10 !== r
              ? f.range10
              : !realFov && f.range10 && f.range90 && f.range10 < f.range90
                ? diagramR * Math.max(0.35, f.range10 / f.range90)
                : undefined;
            const cx = it.pose.x, cy = it.pose.y, yaw = it.pose.yaw;
            // Inverted lidar (Roll ≈ ±180°): scan angles mirror around the heading axis
            const inverted = Math.abs(Math.abs(((it.pose.roll % 360) + 540) % 360 - 180)) < 45;
            const a0 = inverted ? yaw - f.end : yaw + f.start;
            const a1 = inverted ? yaw - f.start : yaw + f.end;
            const u0 = f.usedStart !== undefined ? (inverted ? yaw - f.usedEnd! : yaw + f.usedStart) : undefined;
            const u1 = f.usedEnd !== undefined ? (inverted ? yaw - f.usedStart! : yaw + f.usedEnd) : undefined;
            const midA = rad(((u0 ?? a0) + (u1 ?? a1)) / 2);
            const lx = cx + Math.cos(midA) * (r * 0.86);
            const ly = cy + Math.sin(midA) * (r * 0.86);
            return (
              <g key={`fov-${idOf(it.module)}`} className={`fov${known ? '' : ' no-range'}`} strokeWidth={stroke}>
                <path d={wedge(cx, cy, r, a0, a1)} className="fov-full" />
                {u0 !== undefined && u1 !== undefined && <path d={wedge(cx, cy, r, u0, u1)} className="fov-used" />}
                {rNear !== undefined && <path d={wedge(cx, cy, rNear, u0 ?? a0, u1 ?? a1)} className="fov-near" strokeWidth={stroke} />}
                {!realFov && known && (
                  <text x={lx} y={-ly} fontSize={font * 0.82} transform="scale(1,-1)" textAnchor="middle" className="fov-tag">
                    {`${Math.round(known / 100) / 10}m`}
                  </text>
                )}
              </g>
            );
          })}
          {ordered.map((it) => {
            const id = idOf(it.module);
            const o = outline(it, view);
            const cls = `mod t-${it.type}${selected === id ? ' sel' : ''}${it.enabled ? '' : ' off'}${it.type === 'chassis' ? ' body' : ''}`;
            const cu = ax.u(it.pose.x, it.pose.y, it.pose.z), cv = ax.v(it.pose.x, it.pose.y, it.pose.z);
            const isWheel = it.type === 'driveWheel';
            return (
              <g key={id} className={cls} onClick={(e) => { e.stopPropagation(); onPick(id); }} onDoubleClick={() => onOpen(id)}>
                <title>{`${it.name} · ${it.type}/${it.subType} · (${Math.round(it.pose.x)}, ${Math.round(it.pose.y)}, ${Math.round(it.pose.z)}) mm`}</title>
                {o?.kind === 'circle' && isWheel ? (
                  <>
                    <circle cx={o.cx} cy={o.cy} r={o.r} strokeWidth={stroke * 1.6} className="wheel-tire" />
                    <circle cx={o.cx} cy={o.cy} r={o.r! * 0.52} strokeWidth={stroke} className="wheel-hub" />
                    <line x1={o.cx - o.r! * 0.28} x2={o.cx + o.r! * 0.28} y1={o.cy} y2={o.cy} strokeWidth={stroke * 0.9} className="wheel-axle" />
                    <line x1={o.cx} x2={o.cx} y1={o.cy - o.r! * 0.28} y2={o.cy + o.r! * 0.28} strokeWidth={stroke * 0.9} className="wheel-axle" />
                  </>
                ) : o?.kind === 'circle' ? (
                  <circle cx={o.cx} cy={o.cy} r={o.r} strokeWidth={stroke} />
                ) : null}
                {o?.kind === 'rect' && (
                  <rect
                    x={o.cx - o.a! / 2} y={o.cy - o.b! / 2} width={o.a} height={o.b}
                    rx={isWheel ? Math.min(o.a!, o.b!) * 0.22 : it.type === 'chassis' ? Math.min(o.a!, o.b!) * 0.025 : undefined}
                    strokeWidth={stroke}
                    transform={o.rot ? `rotate(${o.rot} ${o.cx} ${o.cy})` : undefined}
                  />
                )}
                {!o && <circle cx={cu} cy={cv} r={stroke * 4} strokeWidth={stroke} />}
                {view === 'top' && it.fov && <line x1={cu} y1={cv} x2={cu + Math.cos(rad(it.pose.yaw)) * stroke * 25} y2={cv + Math.sin(rad(it.pose.yaw)) * stroke * 25} className="heading" strokeWidth={stroke * 1.5} />}
              </g>
            );
          })}
          {/* obstacle-avoidance box: dashed outline above the modules so it is never hidden by the chassis */}
          {boxes.map((b) => {
            const o = boxOutline(b, view);
            const tag = `${t('lay.safetyBox')}${b.usageDesc ? ` · ${b.usageDesc}` : ''}`;
            const dims = `${b.length} × ${b.width} × ${b.height} mm`;
            return (
              <g key={b.id} className="safety-box" onDoubleClick={onOpenBox}>
                <title>{`${tag}\n${dims}\n${t('lay.safetyBoxCentre')} (${b.center.x}, ${b.center.y}, ${b.center.z}) mm`}</title>
                <rect x={o.cx - o.a / 2} y={o.cy - o.b / 2} width={o.a} height={o.b} />
                <text x={o.cx - o.a / 2 + font * 0.3} y={-(o.cy + o.b / 2) - font * 0.4} fontSize={font * 0.85} transform="scale(1,-1)">{tag}</text>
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
  const project = useStore((s) => s.project);
  const rev = useStore((s) => s.rev);
  const selected = useStore((s) => s.selected);
  const select = useStore((s) => s.select);
  const uiMode = useStore((s) => s.uiMode);
  const [view, setView] = useState<View>('top');
  const [showLabels, setShowLabels] = useState(true);
  const [showFov, setShowFov] = useState(true);
  const [realFov, setRealFov] = useState(false);
  const [showBox, setShowBox] = useState(true);
  const [showInfo, setShowInfo] = useState(() => uiMode !== 'cockpit');
  const [fitNonce, setFitNonce] = useState(0);
  const items = useMemo(() => (project ? layoutItems(project) : []), [project, rev]); // eslint-disable-line react-hooks/exhaustive-deps
  const drawn = useMemo(() => items.filter((i) => i.placed || i.shape), [items]);
  const boxes = useMemo(() => (project ? safetyBoxes(project) : []), [project, rev]); // eslint-disable-line react-hooks/exhaustive-deps
  const shownBoxes = useMemo(() => (showBox ? boxes : []), [showBox, boxes]);
  const openBox = () => select(null, 'functions');
  const unplaced = useMemo(() => items.filter((i) => !i.placed && i.type !== 'chassis'), [items]);
  if (!project) return null;
  const sel = items.find((i) => idOf(i.module) === selected);

  return (
    <div className="layout">
      <div className="layout-bar">
        <div className="seg" role="tablist">
          {(['top', 'side', 'front', '3d'] as View[]).map((v) => <button key={v} role="tab" aria-selected={view === v} className={view === v ? 'on' : ''} onClick={() => setView(v)}>{t(`lay.${v}`)}</button>)}
        </div>
        <label className="check"><input type="checkbox" checked={showLabels} onChange={(e) => setShowLabels(e.target.checked)} /> {t('lay.labels')}</label>
        {view === 'top' && <label className="check"><input type="checkbox" checked={showFov} onChange={(e) => setShowFov(e.target.checked)} /> {t('lay.fov')}</label>}
        {boxes.length > 0 && <label className="check" title={t('lay.safetyBoxTitle')}><input type="checkbox" checked={showBox} onChange={(e) => setShowBox(e.target.checked)} /> {t('lay.safetyBox')}</label>}
        {(view === 'top' || view === '3d') && showFov && (
          <button className={`ghost small${realFov ? ' on' : ''}`} onClick={() => setRealFov((v) => !v)} title={t('lay.fovScaleTitle')}>
            {t(realFov ? 'lay.fovReal' : 'lay.fovDiagram')}
          </button>
        )}
        {view !== '3d' && <button className="ghost small" onClick={() => setFitNonce((n) => n + 1)}>{t('lay.fit')}</button>}
        <button className={`ghost small${showInfo ? ' on' : ''}`} onClick={() => setShowInfo((v) => !v)}>
          {t(showInfo ? 'lay.hideInfo' : 'lay.showInfo')}
        </button>
        {uiMode !== 'cockpit' && <span className="muted small">{t('lay.hint')}</span>}
      </div>
      {drawn.length === 0 ? <p className="empty">{t('lay.none')}</p> : view === '3d' ? (
        <Suspense fallback={<p className="empty">{t('lay.loading3d')}</p>}>
          <Scene3D items={drawn} boxes={shownBoxes} selected={selected} realFov={realFov} onPick={(id) => select(id)} onOpen={(id) => select(id, 'properties')} />
        </Suspense>
      ) : (
        <Plan items={drawn} boxes={shownBoxes} onOpenBox={openBox} view={view} resetKey={`${project.name}|${view}`} fitNonce={fitNonce} showLabels={showLabels} showFov={showFov} realFov={realFov} selected={selected} onPick={(id) => select(id)} onOpen={(id) => select(id, 'properties')} />
      )}
      {showInfo && (
        <div className="layout-info">
          {view === 'top' && (
            <p className="legend"><span className="sw fov-full" /> {t('lay.fov')} <span className="sw fov-used" /> {t('lay.used')} <span className="muted">· {t('lay.range')} {t('lay.range90')} / {t('lay.range10')} · {t('lay.noRangeHint')}</span></p>
          )}
          <p className="muted small">{t('lay.centred')}</p>
          {shownBoxes.map((b) => (
            <p key={b.id} className="small">
              <span className="sw safety" /> <b>{t('lay.safetyBox')}</b>{b.usageDesc && <> · {b.usageDesc}</>} · {b.length} × {b.width} × {b.height} mm · {t('lay.safetyBoxCentre')} ({b.center.x}, {b.center.y}, {b.center.z}) mm
              {' '}<button className="link small" onClick={openBox}>{t('lay.safetyBoxEdit')}</button>
            </p>
          ))}
          {sel && (
            <p>
              <b>{t('lay.selected')}:</b> {sel.name} <span className="muted">({typeLabel(t, sel.type)})</span> · {t('lay.pose')} x {Math.round(sel.pose.x)}, y {Math.round(sel.pose.y)}, z {Math.round(sel.pose.z)} mm, yaw {Math.round(sel.pose.yaw)}°
              {sel.fov && <> · {t('lay.fov')} {sel.fov.start}° … {sel.fov.end}°{sel.fov.usedStart !== undefined && ` (${sel.fov.usedStart}° … ${sel.fov.usedEnd}°)`}{sel.fov.range90 ? ` · ${sel.fov.range90 / 1000} m` : ` · ${t('lay.noRange')}`}</>}
            </p>
          )}
          {unplaced.length > 0 && <p className="muted small">{t('lay.unplaced', { names: unplaced.map((i) => i.name).join(', ') })}</p>}
        </div>
      )}
    </div>
  );
}
