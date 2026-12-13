/** Graphical 2D spatial diff blueprint: overlays Model A and Model B with diff states, collision-free labels and move vectors. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { layoutItems, type LayoutItem, type Project, type ProjectDiff } from '@amr/core';
import { useT } from '../i18n';

type View = 'top' | 'side' | 'front';
type Status = 'onlyA' | 'onlyB' | 'changed' | 'same';

const rad = (d: number) => (d * Math.PI) / 180;
const AXES: Record<View, { u: (x: number, y: number, z: number) => number; v: (x: number, y: number, z: number) => number }> = {
  top: { u: (x) => x, v: (_x, y) => y },
  side: { u: (x) => x, v: (_x, _y, z) => z },
  front: { u: (_x, y) => y, v: (_x, _y, z) => z },
};

interface Shape2D { kind: 'rect' | 'circle'; cx: number; cy: number; a?: number; b?: number; r?: number; rot?: number }

function shape2d(it: LayoutItem, view: View): Shape2D | null {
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
  const along = view === 'side' ? (turned ? s.w : s.l) : (turned ? s.l : s.w);
  return { kind: 'rect', cx, cy, a: along, b: s.h, rot: 0 };
}

interface DiffEntry {
  name: string;
  status: Status;
  changeCount: number;
  a?: LayoutItem;
  b?: LayoutItem;
  moved: boolean;
  dx: number;
  dy: number;
  dz: number;
}

interface PlacedLabel {
  name: string;
  status: Status;
  x: number;
  y: number;
  anchor: 'start' | 'middle' | 'end';
  leader?: [number, number, number, number];
}

function placeDiffLabels(entries: DiffEntry[], view: View, font: number, selected: string | null): PlacedLabel[] {
  const ax = AXES[view];
  const taken: { x0: number; x1: number; y0: number; y1: number }[] = [];
  const hit = (b: (typeof taken)[number]) => taken.some((t) => b.x0 < t.x1 && b.x1 > t.x0 && b.y0 < t.y1 && b.y1 > t.y0);
  const candidates = entries
    .filter((e) => (e.status !== 'same' || e.name === selected) && (e.a?.type ?? e.b?.type) !== 'chassis')
    .sort((a, b) => (a.name === selected ? -1 : b.name === selected ? 1 : b.changeCount - a.changeCount));
  const out: PlacedLabel[] = [];
  for (const e of candidates) {
    const it = e.b ?? e.a!;
    const o = shape2d(it, view);
    const cx = o?.cx ?? ax.u(it.pose.x, it.pose.y, it.pose.z);
    const cy = o?.cy ?? ax.v(it.pose.x, it.pose.y, it.pose.z);
    const rx = o ? (o.r ?? (o.a ?? 0) / 2) : font * 0.5;
    const ry = o ? (o.r ?? (o.b ?? 0) / 2) : font * 0.5;
    const cjkUnits = [...e.name].reduce((acc, ch) => acc + (/[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? 1.0 : 0.62), 0);
    const w = cjkUnits * font + font * 0.5;
    const h = font * 1.25;
    const gap = font * 0.45;
    const ring = (d: number): [number, number, PlacedLabel['anchor']][] => [
      [cx, cy + ry + d, 'middle'],
      [cx, cy - ry - d - h, 'middle'],
      [cx + rx + d, cy - h / 2, 'start'],
      [cx - rx - d, cy - h / 2, 'end'],
      [cx + rx + d, cy + ry + d * 0.6, 'start'],
      [cx - rx - d, cy + ry + d * 0.6, 'end'],
      [cx + rx + d, cy - ry - d * 0.6 - h, 'start'],
      [cx - rx - d, cy - ry - d * 0.6 - h, 'end'],
    ];
    const spots = [
      ...ring(gap).map((s) => [...s, false] as const),
      ...[1.8, 3.4, 5.4].flatMap((k) => ring(gap + h * k).map((s) => [...s, true] as const)),
    ];
    for (const [x, y, anchor, far] of spots) {
      const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
      const box = { x0, x1: x0 + w, y0: y, y1: y + h };
      if (hit(box)) continue;
      taken.push(box);
      const lx = anchor === 'start' ? x : anchor === 'end' ? x : cx;
      const ly = y < cy ? y + h : y;
      const dx = lx - cx, dy = ly - cy, len = Math.hypot(dx, dy) || 1;
      const edgeR = Math.min(rx, ry);
      out.push({
        name: e.name,
        status: e.status,
        x,
        y: y + h * 0.2,
        anchor,
        ...(far ? { leader: [cx + (dx / len) * edgeR, cy + (dy / len) * edgeR, lx, ly] as [number, number, number, number] } : {}),
      });
      break;
    }
  }
  return out;
}

function drawGeom(o: Shape2D | null, cu: number, cv: number, stroke: number, isChassis: boolean, isWheel: boolean) {
  if (!o) return <circle cx={cu} cy={cv} r={stroke * 4} strokeWidth={stroke} />;
  if (o.kind === 'circle') return <circle cx={o.cx} cy={o.cy} r={o.r} strokeWidth={stroke} />;
  return (
    <rect
      x={o.cx - o.a! / 2}
      y={o.cy - o.b! / 2}
      width={o.a}
      height={o.b}
      rx={isWheel ? Math.min(o.a!, o.b!) * 0.22 : isChassis ? Math.min(o.a!, o.b!) * 0.025 : undefined}
      strokeWidth={stroke}
      transform={o.rot ? `rotate(${o.rot} ${o.cx} ${o.cy})` : undefined}
    />
  );
}

export function CompareVisual({
  projectA,
  projectB,
  diff,
  selected,
  onSelect,
}: {
  projectA: Project;
  projectB: Project;
  diff: ProjectDiff;
  selected: string | null;
  onSelect: (name: string | null) => void;
}) {
  const t = useT();
  const [view, setView] = useState<View>('top');
  const [showUnchanged, setShowUnchanged] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [fitNonce, setFitNonce] = useState(0);
  const svgRef = useRef<SVGSVGElement>(null);
  const [svgWidth, setSvgWidth] = useState(560);

  const entries = useMemo<DiffEntry[]>(() => {
    const mapA = new Map(layoutItems(projectA).filter((i) => i.placed || i.shape).map((i) => [i.name, i]));
    const mapB = new Map(layoutItems(projectB).filter((i) => i.placed || i.shape).map((i) => [i.name, i]));
    const removedSet = new Set(diff.removed);
    const addedSet = new Set(diff.added);
    const changedMap = new Map(diff.modules.map((m) => [m.module, m.changes.length]));
    const names = new Set([...mapA.keys(), ...mapB.keys()]);
    const list: DiffEntry[] = [];
    for (const name of names) {
      const a = mapA.get(name);
      const b = mapB.get(name);
      const status: Status = removedSet.has(name)
        ? 'onlyA'
        : addedSet.has(name)
          ? 'onlyB'
          : changedMap.has(name)
            ? 'changed'
            : 'same';
      const dx = a && b ? b.pose.x - a.pose.x : 0;
      const dy = a && b ? b.pose.y - a.pose.y : 0;
      const dz = a && b ? b.pose.z - a.pose.z : 0;
      const moved = Boolean(a && b && (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5 || Math.abs(dz) > 0.5));
      list.push({ name, status, changeCount: changedMap.get(name) ?? 0, a, b, moved, dx, dy, dz });
    }
    const zRank = (e: DiffEntry) => {
      const tp = e.a?.type ?? e.b?.type;
      if (e.name === selected) return 7;
      if (tp === 'chassis') return 0;
      if (tp === 'autobody') return 1;
      if (e.status === 'same') return 2;
      if (tp === 'driveWheel') return 5;
      if (e.status === 'changed') return 4;
      return 6;
    };
    return list.sort((x, y) => zRank(x) - zRank(y));
  }, [projectA, projectB, diff, selected]);

  const visible = useMemo(
    () => entries.filter((e) => showUnchanged || e.status !== 'same' || (e.a?.type ?? e.b?.type) === 'chassis'),
    [entries, showUnchanged],
  );

  const fit = useMemo(() => {
    let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
    const ax = AXES[view];
    const push = (it?: LayoutItem) => {
      if (!it) return;
      const o = shape2d(it, view);
      const cu = o?.cx ?? ax.u(it.pose.x, it.pose.y, it.pose.z);
      const cv = o?.cy ?? ax.v(it.pose.x, it.pose.y, it.pose.z);
      const ext = o ? (o.r ?? Math.max(o.a ?? 0, o.b ?? 0) / 2) : 20;
      minU = Math.min(minU, cu - ext); maxU = Math.max(maxU, cu + ext);
      minV = Math.min(minV, cv - ext); maxV = Math.max(maxV, cv + ext);
    };
    for (const e of entries) { push(e.a); push(e.b); }
    if (!Number.isFinite(minU)) return { x: -500, y: -500, w: 1000, h: 1000 };
    const pad = Math.max(maxU - minU, maxV - minV) * 0.22 + 50;
    return { x: minU - pad, y: -(maxV + pad), w: maxU - minU + 2 * pad, h: maxV - minV + 2 * pad };
  }, [entries, view]);

  const [box, setBox] = useState(fit);
  const resetKey = `${projectA.name}|${projectB.name}|${view}`;
  useEffect(() => setBox(fit), [resetKey, fitNonce]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const el = svgRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setSvgWidth(el.clientWidth || 560));
    ro.observe(el);
    setSvgWidth(el.clientWidth || 560);
    return () => ro.disconnect();
  }, []);

  const drag = useRef<{ x: number; y: number; box: typeof box } | null>(null);
  const onWheel = (e: React.WheelEvent) => {
    const el = svgRef.current!;
    const r = el.getBoundingClientRect();
    const k = e.deltaY > 0 ? 1.15 : 1 / 1.15;
    const px = box.x + ((e.clientX - r.left) / r.width) * box.w;
    const py = box.y + ((e.clientY - r.top) / r.height) * box.h;
    setBox({ x: px - (px - box.x) * k, y: py - (py - box.y) * k, w: box.w * k, h: box.h * k });
  };

  const scale = box.w / Math.max(svgWidth, 200);
  const stroke = scale * 1.25;
  const font = scale * 11;
  const ax = AXES[view];
  const axisU = view === 'front' ? '+Y' : '+X';
  const axisV = view === 'top' ? '+Y' : '+Z';
  const placedLabels = useMemo(
    () => (showLabels ? placeDiffLabels(visible, view, font, selected) : []),
    [visible, view, font, selected, showLabels],
  );

  return (
    <div className="cmp-vis">
      <div className="cmp-vis-bar">
        <div className="seg" role="tablist">
          {(['top', 'side', 'front'] as View[]).map((v) => (
            <button key={v} role="tab" aria-selected={view === v} className={view === v ? 'on' : ''} onClick={() => setView(v)}>
              {t(`lay.${v}`)}
            </button>
          ))}
        </div>
        <label className="check">
          <input type="checkbox" checked={showUnchanged} onChange={(e) => setShowUnchanged(e.target.checked)} />
          {t('cmp.showSame')}
        </label>
        <label className="check">
          <input type="checkbox" checked={showLabels} onChange={(e) => setShowLabels(e.target.checked)} />
          {t('lay.labels')}
        </label>
        <button className="ghost small" onClick={() => setFitNonce((n) => n + 1)}>{t('lay.fit')}</button>
        {selected && <button className="ghost small" onClick={() => onSelect(null)}>{t('cmp.clearPick')}</button>}
      </div>

      <div className="cmp-canvas">
        <svg
          ref={svgRef}
          viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={t('cmp.visualLabel')}
          onWheel={onWheel}
          onClick={() => onSelect(null)}
          onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, box }; (e.target as Element).setPointerCapture?.(e.pointerId); }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d || !svgRef.current) return;
            const k = d.box.w / svgRef.current.clientWidth;
            setBox({ ...d.box, x: d.box.x - (e.clientX - d.x) * k, y: d.box.y - (e.clientY - d.y) * k });
          }}
          onPointerUp={() => { drag.current = null; }}
        >
          <defs>
            <marker id="cmp-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" className="cmp-arrow-head" />
            </marker>
          </defs>
          <g transform="scale(1,-1)">
            <line x1={box.x - box.w} x2={box.x + 2 * box.w} y1={0} y2={0} className={view === 'top' ? 'axis' : 'ground'} strokeWidth={stroke * (view === 'top' ? 0.6 : 1.1)} />
            <line y1={-box.y - 2 * box.h} y2={-box.y + box.h} x1={0} x2={0} className="axis" strokeWidth={stroke * 0.6} />
            <text x={box.x + box.w - font * 2.2} y={-font * 0.5} fontSize={font * 0.85} transform="scale(1,-1)" className="axis-label">{axisU}</text>
            <text x={font * 0.4} y={box.y + font * 1.4} fontSize={font * 0.85} transform="scale(1,-1)" className="axis-label">{axisV}</text>

            {visible.map((e) => {
              const primary = e.b ?? e.a!;
              const isChassis = primary.type === 'chassis';
              const isShell = isChassis || primary.type === 'autobody';
              const isWheel = primary.type === 'driveWheel';
              const isSel = selected === e.name;
              const oA = e.a ? shape2d(e.a, view) : null;
              const oB = e.b ? shape2d(e.b, view) : null;
              const cuA = e.a ? (oA?.cx ?? ax.u(e.a.pose.x, e.a.pose.y, e.a.pose.z)) : 0;
              const cvA = e.a ? (oA?.cy ?? ax.v(e.a.pose.x, e.a.pose.y, e.a.pose.z)) : 0;
              const cuB = e.b ? (oB?.cx ?? ax.u(e.b.pose.x, e.b.pose.y, e.b.pose.z)) : 0;
              const cvB = e.b ? (oB?.cy ?? ax.v(e.b.pose.x, e.b.pose.y, e.b.pose.z)) : 0;
              const tip = e.moved
                ? `${e.name} · Δ(${Math.round(e.dx)}, ${Math.round(e.dy)}, ${Math.round(e.dz)}) mm`
                : e.changeCount > 0
                  ? `${e.name} · ${e.changeCount}`
                  : e.name;

              return (
                <g
                  key={e.name}
                  className={`cmp-item st-${e.status}${isShell ? ' body' : ''}${isSel ? ' sel' : ''}`}
                  onClick={(ev) => { ev.stopPropagation(); onSelect(isSel ? null : e.name); }}
                >
                  <title>{tip}</title>
                  {e.status === 'changed' && e.a && (
                    <g className="cmp-ghost-a">
                      {drawGeom(oA, cuA, cvA, stroke, isChassis, isWheel)}
                    </g>
                  )}
                  {e.status === 'changed' && e.b && (
                    <g className="cmp-new-b">
                      {drawGeom(oB, cuB, cvB, stroke, isChassis, isWheel)}
                    </g>
                  )}
                  {e.status === 'changed' && e.moved && Math.hypot(cuB - cuA, cvB - cvA) > stroke * 2 && (
                    <line x1={cuA} y1={cvA} x2={cuB} y2={cvB} className="cmp-move" strokeWidth={stroke * 1.4} markerEnd="url(#cmp-arrow)" />
                  )}
                  {e.status !== 'changed' && drawGeom(oB ?? oA, e.b ? cuB : cuA, e.b ? cvB : cvA, stroke, isChassis, isWheel)}
                </g>
              );
            })}

            {placedLabels.length > 0 && (
              <g className="cmp-labels">
                {placedLabels.map((l) => (
                  <g key={`lbl-${l.name}`}>
                    {l.leader && <line x1={l.leader[0]} y1={l.leader[1]} x2={l.leader[2]} y2={l.leader[3]} className="cmp-leader" />}
                    <text
                      x={l.x}
                      y={-l.y}
                      fontSize={font}
                      transform="scale(1,-1)"
                      textAnchor={l.anchor}
                      className={`st-${l.status}${selected === l.name ? ' sel' : ''}`}
                    >
                      {l.name}
                    </text>
                  </g>
                ))}
              </g>
            )}
          </g>
        </svg>
      </div>

      <div className="cmp-legend">
        <span><i className="cmp-sw st-onlyA" />{t('cmp.legOnlyA')}</span>
        <span><i className="cmp-sw st-onlyB" />{t('cmp.legOnlyB')}</span>
        <span><i className="cmp-sw st-changed" />{t('cmp.legChanged')}</span>
        <span><i className="cmp-sw st-same" />{t('cmp.legSame')}</span>
        <span className="muted">{t('cmp.legTip')}</span>
      </div>
    </div>
  );
}
