/** Precision electrical wiring schematics: auto-typed Bus/Star/Ring diagrams, dual-wing I/O board fan-out diagrams, and paired motor harnesses. */
import { useMemo, useState } from 'react';
import {
  buses, compatiblePorts, ifaceValue, link, links, mainTypeOf, nameOf, portLabel, unlink,
  type Link, type ModuleRef, type Port,
} from '@amr/core';
import { useT, type Key } from '../i18n';
import { idOf, useStore } from '../store';

type TopoKind = 'bus' | 'star' | 'ring';

const IO_INPUT = new Set(['DI', 'PI', 'AI', 'PZTB']);
const IO_OUTPUT = new Set(['DO', 'PO', 'AO']);
const IO_ALL = new Set([...IO_INPUT, ...IO_OUTPUT]);
const BUS_TYPES = new Set(['CAN', 'ETH', 'RS485', 'RS422']);

const WIRE_COLOR: Record<string, string> = {
  CAN: '#f59e0b',
  ETH: '#06b6d4',
  RS485: '#a855f7',
  RS422: '#a855f7',
  RS232: '#a855f7',
  SERIAL: '#a855f7',
  UART: '#a855f7',
  LINE: '#10b981',
  ENCR: '#14b8a6',
  DI: '#f43f5e',
  PI: '#f43f5e',
  AI: '#fb7185',
  PZTB: '#f97316',
  DO: '#38bdf8',
  PO: '#38bdf8',
  AO: '#60a5fa',
};
const colorOf = (type: string) => WIRE_COLOR[type] ?? '#94a3b8';

/** CJK-aware truncation so wide characters never collide with badges or pins inside fixed SVG cards. */
function clipText(s: string, maxUnits: number): string {
  let u = 0;
  let out = '';
  for (const ch of s) {
    const w = /[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? 1.85 : 1;
    if (u + w > maxUnits) return `${out}…`;
    u += w;
    out += ch;
  }
  return s;
}

function hasTerminator(pt: Port): boolean {
  const res = String(ifaceValue(pt.iface, 'resistor') ?? '');
  return /HAVE/i.test(res) && !/NO|NONE|WITHOUT/i.test(res);
}

function portMeta(pt: Port): string {
  const ip = ifaceValue(pt.iface, 'ip');
  if (ip) return String(ip);
  const nodeId = ifaceValue(pt.iface, 'nodeId');
  const baud = ifaceValue(pt.iface, 'baudrate');
  if (nodeId !== undefined && nodeId !== '') return baud ? `#${nodeId} · ${baud}` : `#${nodeId}`;
  return baud ? String(baud) : pt.iface.key;
}

function detectChannelTopo(type: string, ports: Port[], busLinks: Link[]): TopoKind {
  const ids = new Set(ports.map((p) => p.iface.interface_uuid));
  const edges = new Set<string>();
  const adj = new Map<string, Set<string>>();
  for (const id of ids) adj.set(id, new Set());
  for (const l of busLinks) {
    const a = l.a.iface.interface_uuid;
    const b = l.b.iface.interface_uuid;
    if (!ids.has(a) || !ids.has(b) || a === b) continue;
    edges.add(a < b ? `${a}|${b}` : `${b}|${a}`);
    adj.get(a)!.add(b);
    adj.get(b)!.add(a);
  }
  if (ports.length >= 3 && edges.size >= ports.length && [...adj.values()].every((s) => s.size >= 2)) return 'ring';
  if (type === 'CAN' || type === 'RS485' || type === 'RS422') return 'bus';
  return 'star';
}

interface BusChannel {
  id: string;
  head: Port;
  slaves: Port[];
  headPorts: string[];
  links: Link[];
  terminators: number;
  detected: TopoKind;
}

interface BusGroup {
  type: string;
  channels: BusChannel[];
  totalDevices: number;
  topo: TopoKind;
}

interface IoWire {
  boardPort: Port;
  peerPort: Port;
  signal: string;
  reciprocal: boolean;
}

interface IoPeerGroup {
  mod: ModuleRef;
  id: string;
  name: string;
  wires: IoWire[];
}

interface IoBoardDiagram {
  mod: ModuleRef;
  id: string;
  name: string;
  upstream?: string;
  inputs: IoPeerGroup[];
  outputs: IoPeerGroup[];
  inputCount: number;
  outputCount: number;
}

interface HarnessPair {
  key: string;
  a: ModuleRef;
  b: ModuleRef;
  links: { link: Link; portA: string; portB: string }[];
}

const CARD_W = 166;
const CARD_H = 48;

function BusGroupSvg({
  group,
  showLabels,
  selectedModId,
  flaggedPorts,
  fromPort,
  onSelectMod,
  onPortClick,
  onDisconnectPort,
  onUnlinkPair,
}: {
  group: BusGroup;
  showLabels: boolean;
  selectedModId: string | null;
  flaggedPorts: Set<string>;
  fromPort: { uuid: string; type: string; modId: string; label: string } | null;
  onSelectMod: (id: string) => void;
  onPortClick: (pt: Port) => void;
  onDisconnectPort: (pt: Port) => void;
  onUnlinkPair: (a: Port, b: Port) => void;
}) {
  const t = useT();
  const [hoverId, setHoverId] = useState<string | null>(null);
  const color = colorOf(group.type);

  const renderCard = (pt: Port, cx: number, cy: number, isHead: boolean, customSub?: string) => {
    const x = cx - CARD_W / 2;
    const y = cy - CARD_H / 2;
    const modId = idOf(pt.module);
    const modName = nameOf(pt.module.comp);
    const bad = flaggedPorts.has(`${modName}|${pt.iface.key}`);
    const isSel = selectedModId === modId;
    const isFrom = fromPort?.uuid === pt.iface.interface_uuid;
    const canTarget = !!fromPort && !isFrom
      && (fromPort.modId !== modId || (fromPort.type === 'ETH' && pt.iface.type === 'ETH'))
      && compatiblePorts(fromPort.type, pt.iface.type);
    const term = hasTerminator(pt);
    const shortName = clipText(modName, term ? 13 : 18);
    const sub = customSub ?? `${pt.iface.key} · ${portMeta(pt)}`;
    const shortSub = clipText(sub, 19);
    const clipId = `clip-${pt.iface.interface_uuid.replace(/[^a-zA-Z0-9]/g, '')}-${Math.round(cx)}`;

    return (
      <g
        key={`${pt.iface.interface_uuid}:${cx}:${cy}`}
        className={`wg-node${isHead ? ' head' : ''}${isSel ? ' sel' : ''}${bad ? ' err' : ''}${isFrom ? ' from' : ''}${canTarget ? ' target' : ''}${pt.module.comp.bool_disable ? ' off' : ''}`}
        transform={`translate(${x} ${y})`}
        onMouseEnter={() => setHoverId(pt.iface.interface_uuid)}
        onMouseLeave={() => setHoverId(null)}
        onClick={() => onSelectMod(modId)}
      >
        <defs><clipPath id={clipId}><rect width={CARD_W - 18} height={CARD_H} /></clipPath></defs>
        <rect className="wg-card" width={CARD_W} height={CARD_H} rx={7} />
        <rect width={3.5} height={CARD_H} rx={2} fill={color} />
        <g clipPath={`url(#${clipId})`}>
          <text className="wg-title" x={10} y={showLabels ? 18 : 28}>{shortName}</text>
          {showLabels && <text className="wg-pmeta" x={10} y={35}>{shortSub}</text>}
        </g>
        {term && (
          <g transform={`translate(${CARD_W - 35} 5)`}>
            <rect className="wg-term-bg" width={29} height={14} rx={3} />
            <text className="wg-term-tx" x={14.5} y={10} textAnchor="middle">{t('wg.term')}</text>
          </g>
        )}
        <g
          className="wg-pin-group"
          transform={`translate(${CARD_W - 10} ${CARD_H - 11})`}
          onClick={(e) => { e.stopPropagation(); onPortClick(pt); }}
        >
          <circle r={9} fill="transparent" />
          <circle className="wg-pin" r={isFrom || canTarget ? 5.5 : 4} fill={color} />
          <title>{portLabel(pt)}</title>
        </g>
      </g>
    );
  };

  if (group.topo === 'bus') {
    const stepX = 182;
    const headX = 96;
    const startX = headX + 184;
    const rowH = 112;
    const maxSlaves = Math.max(1, ...group.channels.map((c) => c.slaves.length));
    const width = Math.max(520, startX + (maxSlaves - 1) * stepX + 104);
    const height = group.channels.length * rowH + 14;

    return (
      <svg className="wg-bus-svg" viewBox={`0 0 ${width} ${height}`} style={{ minWidth: Math.min(width, 960), height: Math.min(height, 420) }}>
        {group.channels.map((ch, row) => {
          const trunkY = row * rowH + 30;
          const slaveY = trunkY + 56;
          const endX = ch.slaves.length ? startX + (ch.slaves.length - 1) * stepX : startX;
          const badTerm = group.type === 'CAN' && ch.slaves.length >= 2 && ch.terminators > 2;
          return (
            <g key={ch.id}>
              <line x1={headX + CARD_W / 2} y1={trunkY} x2={endX} y2={trunkY} stroke={badTerm ? '#ef4444' : color} strokeWidth={2.6} strokeLinecap="round" />
              <circle cx={endX} cy={trunkY} r={3.5} fill={badTerm ? '#ef4444' : color} />
              {ch.slaves.map((pt, i) => {
                const sx = startX + i * stepX;
                const active = hoverId === pt.iface.interface_uuid || hoverId === ch.head.iface.interface_uuid;
                const dim = hoverId !== null && !active;
                return (
                  <g key={pt.iface.interface_uuid} className={`wg-wire${dim ? ' dim' : ''}`}>
                    <circle cx={sx} cy={trunkY} r={3.2} fill={color} />
                    <line x1={sx} y1={trunkY} x2={sx} y2={slaveY - CARD_H / 2} stroke={color} strokeWidth={active ? 2.6 : 1.8} />
                    <line
                      className="wg-wire-hit"
                      x1={sx} y1={trunkY} x2={sx} y2={slaveY - CARD_H / 2}
                      stroke="transparent" strokeWidth={14}
                      onMouseEnter={() => setHoverId(pt.iface.interface_uuid)}
                      onMouseLeave={() => setHoverId(null)}
                      onClick={() => onDisconnectPort(pt)}
                    >
                      <title>{`${portLabel(ch.head)} ↔ ${portLabel(pt)}`}</title>
                    </line>
                  </g>
                );
              })}
              {renderCard(ch.head, headX, trunkY, true)}
              {ch.slaves.map((pt, i) => renderCard(pt, startX + i * stepX, slaveY, false))}
            </g>
          );
        })}
      </svg>
    );
  }

  // Unified Star or Ring
  const primaryHead = group.channels[0].head;
  const allSpokes: { head: Port; pt: Port; via: string }[] = [];
  const bridgedPorts = new Set<string>();
  const allLinks: Link[] = [];
  for (const ch of group.channels) {
    for (const hp of ch.headPorts) bridgedPorts.add(hp);
    for (const pt of ch.slaves) allSpokes.push({ head: ch.head, pt, via: ch.head.iface.key });
    allLinks.push(...ch.links);
  }
  const hubSub = [...bridgedPorts].sort().join(' / ');

  if (group.topo === 'star') {
    const n = Math.max(1, allSpokes.length);
    const rx = Math.max(200, Math.min(295, 165 + n * 15));
    const ry = Math.max(96, Math.min(156, 82 + n * 10));
    const width = rx * 2 + CARD_W + 38;
    const height = ry * 2 + CARD_H + 38;
    const cx = width / 2;
    const cy = height / 2;

    const coords = allSpokes.map((_, i) => {
      const angle = n === 1 ? 0 : (-Math.PI / 2) + (i * 2 * Math.PI) / n;
      return { x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle) };
    });

    return (
      <svg className="wg-bus-svg" viewBox={`0 0 ${width} ${height}`} style={{ minWidth: Math.min(width, 720), height: Math.min(height, 340) }}>
        <circle cx={cx} cy={cy} r={Math.min(rx, ry) * 0.56} fill="none" stroke={color} strokeOpacity={0.14} strokeDasharray="4 6" />
        <circle cx={cx} cy={cy} r={Math.min(rx, ry) * 0.88} fill="none" stroke={color} strokeOpacity={0.07} />
        {allSpokes.map((s, i) => {
          const pos = coords[i];
          const active = hoverId === s.pt.iface.interface_uuid;
          const dim = hoverId !== null && !active;
          const mx = (cx + pos.x) / 2;
          const my = (cy + pos.y) / 2;
          return (
            <g key={`${s.head.iface.interface_uuid}|${s.pt.iface.interface_uuid}`} className={`wg-wire${dim ? ' dim' : ''}`}>
              <line x1={cx} y1={cy} x2={pos.x} y2={pos.y} stroke={color} strokeWidth={active ? 2.8 : 1.9} />
              {showLabels && (
                <>
                  <rect className="wg-mid-bg" x={mx - 22} y={my - 8} width={44} height={15} rx={4} />
                  <text className="wg-mid-tx" x={mx} y={my + 2.5} textAnchor="middle">{s.via}</text>
                </>
              )}
              <line
                className="wg-wire-hit"
                x1={cx} y1={cy} x2={pos.x} y2={pos.y}
                stroke="transparent" strokeWidth={14}
                onMouseEnter={() => setHoverId(s.pt.iface.interface_uuid)}
                onMouseLeave={() => setHoverId(null)}
                onClick={() => onDisconnectPort(s.pt)}
              >
                <title>{`${portLabel(s.head)} ↔ ${portLabel(s.pt)}`}</title>
              </line>
            </g>
          );
        })}
        {renderCard(primaryHead, cx, cy, true, hubSub)}
        {allSpokes.map((s, i) => renderCard(s.pt, coords[i].x, coords[i].y, false))}
      </svg>
    );
  }

  // Ring topology: render actual clickable link edges between ring nodes
  const ringNodes: { pt: Port; isHead: boolean; sub?: string }[] = [
    { pt: primaryHead, isHead: true, sub: hubSub },
    ...allSpokes.map((s) => ({ pt: s.pt, isHead: false })),
  ];
  const n = Math.max(1, ringNodes.length);
  const rx = Math.max(195, Math.min(285, 145 + n * 16));
  const ry = Math.max(96, Math.min(150, 80 + n * 10));
  const width = rx * 2 + CARD_W + 38;
  const height = ry * 2 + CARD_H + 38;
  const cx = width / 2;
  const cy = height / 2;
  const coords = ringNodes.map((_, i) => {
    const angle = (-Math.PI / 2) + (i * 2 * Math.PI) / n;
    return { x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle) };
  });
  const posByUuid = new Map(ringNodes.map((item, i) => [item.pt.iface.interface_uuid, coords[i]]));

  return (
    <svg className="wg-bus-svg" viewBox={`0 0 ${width} ${height}`} style={{ minWidth: Math.min(width, 720), height: Math.min(height, 340) }}>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={color} strokeOpacity={0.18} strokeDasharray="4 6" />
      {allLinks.map((l) => {
        const pa = posByUuid.get(l.a.iface.interface_uuid);
        const pb = posByUuid.get(l.b.iface.interface_uuid);
        if (!pa || !pb) return null;
        const key = `${l.a.iface.interface_uuid}|${l.b.iface.interface_uuid}`;
        return (
          <g key={key} className="wg-wire">
            <line x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} stroke={color} strokeWidth={2.4} />
            <line
              className="wg-wire-hit"
              x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y}
              stroke="transparent" strokeWidth={14}
              onClick={() => onUnlinkPair(l.a, l.b)}
            >
              <title>{`${portLabel(l.a)} ↔ ${portLabel(l.b)}`}</title>
            </line>
          </g>
        );
      })}
      {ringNodes.map((item, i) => renderCard(item.pt, coords[i].x, coords[i].y, item.isHead, item.sub))}
    </svg>
  );
}

/** Dual-wing I/O fan-out schematic: board in centre, input devices on left wing (→), output devices on right wing (←). */
function IoBoardSvg({
  board,
  showLabels,
  selectedModId,
  flaggedPorts,
  fromPort,
  onSelectMod,
  onPortClick,
  onUnlink,
}: {
  board: IoBoardDiagram;
  showLabels: boolean;
  selectedModId: string | null;
  flaggedPorts: Set<string>;
  fromPort: { uuid: string; type: string; modId: string; label: string } | null;
  onSelectMod: (id: string) => void;
  onPortClick: (pt: Port) => void;
  onUnlink: (a: Port, b: Port) => void;
}) {
  const t = useT();
  const [hoverKey, setHoverKey] = useState<string | null>(null);

  const hasLeft = board.inputs.length > 0;
  const hasRight = board.outputs.length > 0;
  const PEER_W = 172;
  const BOARD_W = 204;
  const WING_GAP = 132;
  const ROW_H = showLabels ? 40 : 30;
  const GAP_Y = 8;

  const peerHeight = (g: IoPeerGroup) => (showLabels ? Math.max(ROW_H, 24 + g.wires.length * 14) : ROW_H);
  const stackHeight = (list: IoPeerGroup[]) => list.reduce((s, g) => s + peerHeight(g) + GAP_Y, 0);

  const leftH = stackHeight(board.inputs);
  const rightH = stackHeight(board.outputs);
  const contentH = Math.max(leftH, rightH, 76);
  const totalH = contentH + 36;

  const padX = 18;
  const boardX = hasLeft ? padX + PEER_W + WING_GAP : padX;
  const rightX = boardX + BOARD_W + WING_GAP;
  const totalW = (hasRight ? rightX + PEER_W : boardX + BOARD_W) + padX;

  const boardH = Math.max(72, Math.min(contentH, Math.max(board.inputCount, board.outputCount) * 19 + 46));
  const boardY = (totalH - boardH) / 2;

  const layoutWing = (list: IoPeerGroup[], x: number) => {
    const hSum = stackHeight(list) - (list.length ? GAP_Y : 0);
    let y = (totalH - hSum) / 2;
    return list.map((g) => {
      const h = peerHeight(g);
      const out = { g, x, y, h };
      y += h + GAP_Y;
      return out;
    });
  };

  const leftBoxes = layoutWing(board.inputs, padX);
  const rightBoxes = layoutWing(board.outputs, rightX);

  const pinYs = (count: number) => {
    if (count <= 1) return [boardY + boardH / 2];
    const top = boardY + 28;
    const span = Math.max(16, boardH - 38);
    return Array.from({ length: count }, (_, i) => top + (span * i) / (count - 1));
  };
  const leftPinYs = pinYs(board.inputCount);
  const rightPinYs = pinYs(board.outputCount);

  let li = 0;
  let ri = 0;
  const wireKey = (w: IoWire) => `${w.boardPort.iface.interface_uuid}|${w.peerPort.iface.interface_uuid}`;

  const renderWing = (
    boxes: ReturnType<typeof layoutWing>,
    side: 'L' | 'R',
  ) => boxes.map(({ g, x, y, h }) => {
    const isSel = selectedModId === g.id;
    const shortName = clipText(g.name, 19);
    return (
      <g key={g.id}>
        {g.wires.map((w, wi) => {
          const bPinY = side === 'L' ? leftPinYs[li++] : rightPinYs[ri++];
          const bPinX = side === 'L' ? boardX : boardX + BOARD_W;
          const pPinX = side === 'L' ? x + PEER_W : x;
          const pPinY = showLabels ? y + 22 + wi * 14 : y + h / 2 + (wi - (g.wires.length - 1) / 2) * 5;
          const midX = (bPinX + pPinX) / 2;
          const d = `M ${pPinX} ${pPinY} C ${midX} ${pPinY}, ${midX} ${bPinY}, ${bPinX} ${bPinY}`;
          const color = w.reciprocal ? colorOf(w.signal) : '#ef4444';
          const k = wireKey(w);
          const active = hoverKey === k || hoverKey === g.id;
          const dim = hoverKey !== null && !active;
          const tagW = Math.max(30, w.boardPort.iface.key.length * 6 + 8);
          const tagX = side === 'L' ? bPinX - tagW - 8 : bPinX + 8;
          const isFrom = fromPort?.uuid === w.boardPort.iface.interface_uuid;
          return (
            <g key={k} className={`wg-wire${dim ? ' dim' : ''}`}>
              <path d={d} fill="none" stroke={color} strokeWidth={active ? 2.6 : 1.6} strokeDasharray={w.reciprocal ? undefined : '4 3'} />
              <g
                className="wg-pin-group"
                transform={`translate(${bPinX} ${bPinY})`}
                onClick={(e) => { e.stopPropagation(); onPortClick(w.boardPort); }}
              >
                <circle r={7} fill="transparent" />
                <circle className="wg-pin" r={isFrom ? 5 : 3.2} fill={color} />
                <title>{portLabel(w.boardPort)}</title>
              </g>
              <circle cx={pPinX} cy={pPinY} r={2.8} fill={color} />
              {(showLabels || active) && (
                <g transform={`translate(${tagX} ${bPinY - 7})`}>
                  <rect className="wg-mid-bg" width={tagW} height={14} rx={3} />
                  <text className="wg-pin-tag" x={tagW / 2} y={10} textAnchor="middle">
                    {w.boardPort.iface.key}
                  </text>
                </g>
              )}
              <path
                className="wg-wire-hit"
                d={d} fill="none" stroke="transparent" strokeWidth={12}
                onMouseEnter={() => setHoverKey(k)}
                onMouseLeave={() => setHoverKey(null)}
                onClick={() => onUnlink(w.boardPort, w.peerPort)}
              >
                <title>{`${portLabel(w.boardPort)} ↔ ${portLabel(w.peerPort)}`}</title>
              </path>
            </g>
          );
        })}

        <g
          className={`wg-node${isSel ? ' sel' : ''}${g.mod.comp.bool_disable ? ' off' : ''}`}
          transform={`translate(${x} ${y})`}
          onMouseEnter={() => setHoverKey(g.id)}
          onMouseLeave={() => setHoverKey(null)}
          onClick={() => onSelectMod(g.id)}
        >
          <rect className="wg-card" width={PEER_W} height={h} rx={6} />
          <rect
            x={side === 'L' ? PEER_W - 3.5 : 0}
            width={3.5}
            height={h}
            rx={2}
            fill={colorOf(g.wires[0].signal)}
          />
          <text className="wg-title" x={9} y={showLabels ? 16 : 19}>{shortName}</text>
          {showLabels && g.wires.map((w, wi) => {
            const bad = flaggedPorts.has(`${g.name}|${w.peerPort.iface.key}`);
            // Inputs flow peer -> board; outputs flow board -> peer
            const arrow = side === 'L' ? '→' : '←';
            return (
              <text key={wireKey(w)} className={`wg-pmeta${bad ? ' bad' : ''}`} x={9} y={30 + wi * 14}>
                {clipText(`${w.peerPort.iface.key} ${arrow} ${w.boardPort.iface.key}`, 22)}
              </text>
            );
          })}
        </g>
      </g>
    );
  });

  return (
    <svg className="wg-io-svg" viewBox={`0 0 ${totalW} ${totalH}`} style={{ minWidth: Math.min(totalW, 820), height: totalH }}>
      {hasLeft && <text className="wg-wing-label" x={padX} y={14}>{t('wg.ioIn', { n: board.inputCount })}</text>}
      {hasRight && <text className="wg-wing-label" x={rightX} y={14}>{t('wg.ioOut', { n: board.outputCount })}</text>}

      {renderWing(leftBoxes, 'L')}
      {renderWing(rightBoxes, 'R')}

      <g
        className={`wg-node head${selectedModId === board.id ? ' sel' : ''}`}
        transform={`translate(${boardX} ${boardY})`}
        onClick={() => onSelectMod(board.id)}
      >
        <rect className="wg-card wg-pcb" width={BOARD_W} height={boardH} rx={8} />
        <text className="wg-title" x={BOARD_W / 2} y={20} textAnchor="middle">
          {clipText(board.name, 20)}
        </text>
        {board.upstream && (
          <text className="wg-pmeta" x={BOARD_W / 2} y={36} textAnchor="middle">
            {clipText(`↑ ${board.upstream}`, 24)}
          </text>
        )}
      </g>
    </svg>
  );
}

export function WiringGraph({ compact = false }: { compact?: boolean }) {
  const t = useT();
  const project = useStore((s) => s.project);
  const rev = useStore((s) => s.rev);
  const edit = useStore((s) => s.edit);
  const select = useStore((s) => s.select);
  const notify = useStore((s) => s.notify);
  const report = useStore((s) => s.report);
  const selected = useStore((s) => s.selected);

  const [filter, setFilter] = useState<string>('all');
  const [showLabels, setShowLabels] = useState(true);
  const [fromPort, setFromPort] = useState<{ uuid: string; type: string; modId: string; label: string } | null>(null);
  const [confirmAction, setConfirmAction] = useState<{ label: string; run: () => void } | null>(null);

  const data = useMemo(() => {
    if (!project) return null;
    const allLinks = links(project);
    const byType = new Map<string, BusChannel[]>();
    const usedLinkKeys = new Set<string>();
    const upstreamOf = new Map<string, string>();

    for (const b of buses(project)) {
      if (!BUS_TYPES.has(b.type) && b.ports.length <= 2) continue;
      const portIds = new Set(b.ports.map((p) => p.iface.interface_uuid));
      const bLinks = allLinks.filter((l) => portIds.has(l.a.iface.interface_uuid) && portIds.has(l.b.iface.interface_uuid));
      for (const l of bLinks) usedLinkKeys.add(`${l.a.iface.interface_uuid}|${l.b.iface.interface_uuid}`);

      const head = b.ports.find((pt) => mainTypeOf(pt.module.comp) === 'mainCPU') ?? b.ports[0];
      const headPorts = b.ports.filter((pt) => pt.module.comp === head.module.comp).map((pt) => pt.iface.key);
      const slaves = b.ports
        .filter((pt) => pt.module.comp !== head.module.comp)
        .sort((a, b2) => {
          const na = Number(ifaceValue(a.iface, 'nodeId'));
          const nb = Number(ifaceValue(b2.iface, 'nodeId'));
          if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb) return na - nb;
          return portLabel(a).localeCompare(portLabel(b2));
        });
      for (const s of slaves) {
        const sid = idOf(s.module);
        if (!upstreamOf.has(sid)) upstreamOf.set(sid, portLabel(head));
      }
      if (slaves.length === 0) continue;
      const terminators = [head, ...slaves].filter(hasTerminator).length;
      const ch: BusChannel = {
        id: head.iface.interface_uuid,
        head,
        slaves,
        headPorts,
        links: bLinks,
        terminators,
        detected: detectChannelTopo(b.type, [head, ...slaves], bLinks),
      };
      (byType.get(b.type) ?? byType.set(b.type, []).get(b.type)!).push(ch);
    }

    const busGroups: BusGroup[] = [...byType.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([type, channels]) => {
        channels.sort((a, b) => portLabel(a.head).localeCompare(portLabel(b.head)));
        const topo: TopoKind = channels.some((c) => c.detected === 'ring') ? 'ring' : channels[0].detected;
        const totalDevices = channels.reduce((s, c) => s + c.slaves.length, 0);
        return { type, channels, totalDevices, topo };
      });

    const remaining = allLinks.filter((l) => !usedLinkKeys.has(`${l.a.iface.interface_uuid}|${l.b.iface.interface_uuid}`));
    const ioLinks = remaining.filter((l) => IO_ALL.has(l.a.iface.type) || IO_ALL.has(l.b.iface.type));
    const otherLinks = remaining.filter((l) => !IO_ALL.has(l.a.iface.type) && !IO_ALL.has(l.b.iface.type));

    const ioDegree = new Map<string, number>();
    for (const l of ioLinks) {
      ioDegree.set(idOf(l.a.module), (ioDegree.get(idOf(l.a.module)) ?? 0) + 1);
      ioDegree.set(idOf(l.b.module), (ioDegree.get(idOf(l.b.module)) ?? 0) + 1);
    }
    const hubRank = (m: ModuleRef) => {
      const mt = mainTypeOf(m.comp);
      const base = (mt === 'extendedlnterface' || mt === 'intergratedController' || mt === 'mainCPU') ? 1000 : 0;
      return base + (ioDegree.get(idOf(m)) ?? 0);
    };

    const boardMap = new Map<string, { mod: ModuleRef; inMap: Map<string, IoPeerGroup>; outMap: Map<string, IoPeerGroup>; inCount: number; outCount: number }>();
    for (const l of ioLinks) {
      const aIsBoard = hubRank(l.a.module) >= hubRank(l.b.module);
      const boardPort = aIsBoard ? l.a : l.b;
      const peerPort = aIsBoard ? l.b : l.a;
      const bId = idOf(boardPort.module);
      const pId = idOf(peerPort.module);
      const entry = boardMap.get(bId) ?? boardMap.set(bId, {
        mod: boardPort.module, inMap: new Map(), outMap: new Map(), inCount: 0, outCount: 0,
      }).get(bId)!;
      const isInput = IO_INPUT.has(boardPort.iface.type);
      const targetMap = isInput ? entry.inMap : entry.outMap;
      const pg = targetMap.get(pId) ?? targetMap.set(pId, {
        mod: peerPort.module, id: pId, name: nameOf(peerPort.module.comp), wires: [],
      }).get(pId)!;
      pg.wires.push({ boardPort, peerPort, signal: boardPort.iface.type, reciprocal: l.reciprocal });
      if (isInput) entry.inCount++; else entry.outCount++;
    }

    const ioBoards: IoBoardDiagram[] = [...boardMap.values()]
      .map((e) => ({
        mod: e.mod,
        id: idOf(e.mod),
        name: nameOf(e.mod.comp),
        upstream: upstreamOf.get(idOf(e.mod)),
        inputs: [...e.inMap.values()].sort((a, b) => a.name.localeCompare(b.name)),
        outputs: [...e.outMap.values()].sort((a, b) => a.name.localeCompare(b.name)),
        inputCount: e.inCount,
        outputCount: e.outCount,
      }))
      .sort((a, b) => (b.inputCount + b.outputCount) - (a.inputCount + a.outputCount) || a.name.localeCompare(b.name));

    const pairMap = new Map<string, HarnessPair>();
    for (const l of otherLinks) {
      const ia = idOf(l.a.module), ib = idOf(l.b.module);
      const swap = ia > ib;
      const aMod = swap ? l.b.module : l.a.module;
      const bMod = swap ? l.a.module : l.b.module;
      const portA = swap ? l.b.iface.key : l.a.iface.key;
      const portB = swap ? l.a.iface.key : l.b.iface.key;
      const key = `${idOf(aMod)}|${idOf(bMod)}`;
      const existing = pairMap.get(key);
      if (existing) existing.links.push({ link: l, portA, portB });
      else pairMap.set(key, { key, a: aMod, b: bMod, links: [{ link: l, portA, portB }] });
    }
    const harnesses = [...pairMap.values()].sort((x, y) => nameOf(x.a.comp).localeCompare(nameOf(y.a.comp)));

    return { busGroups, ioBoards, harnesses };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project, rev]);

  if (!project || !data) return null;

  const flaggedPorts = new Set(
    (report?.findings ?? []).filter((f) => f.level !== 'info' && f.path?.startsWith('if/')).map((f) => `${f.module}|${f.path!.split('/')[1]}`),
  );

  const onPortClick = (pt: Port) => {
    const modId = idOf(pt.module);
    if (!fromPort) {
      setFromPort({ uuid: pt.iface.interface_uuid, type: pt.iface.type, modId, label: portLabel(pt) });
      setConfirmAction(null);
      return;
    }
    if (fromPort.uuid === pt.iface.interface_uuid) { setFromPort(null); return; }
    const err = edit((p) => link(p, fromPort.uuid, pt.iface.interface_uuid));
    if (err) notify('error', err);
    else notify('ok', t('wir.connected'));
    setFromPort(null);
  };

  /** Disconnect a port from every peer it is actually wired to (works for daisy-chained CAN and multi-port ETH). */
  const askDisconnectPort = (pt: Port) => {
    setFromPort(null);
    setConfirmAction({
      label: portLabel(pt),
      run: () => {
        const err = edit((p) => {
          for (const u of [...pt.iface.linked_interface_uuid]) unlink(p, pt.iface.interface_uuid, u);
        });
        if (err) notify('error', err);
        setConfirmAction(null);
      },
    });
  };

  const askUnlinkPair = (a: Port, b: Port) => {
    setFromPort(null);
    setConfirmAction({
      label: `${portLabel(a)} ↔ ${portLabel(b)}`,
      run: () => {
        const err = edit((p) => unlink(p, a.iface.interface_uuid, b.iface.interface_uuid));
        if (err) notify('error', err);
        setConfirmAction(null);
      },
    });
  };

  const showBuses = filter === 'all' ? data.busGroups : data.busGroups.filter((g) => g.type === filter);
  const showIo = filter === 'all' || filter === 'io';
  const showHarness = filter === 'all' || filter === 'harness';

  return (
    <section className={`wg-wrap${compact ? ' compact' : ''}`} aria-label={t('wir.view.graph')}>
      <div className="wg-bar">
        <div className="wg-filters" role="group" aria-label={t('wg.filter')}>
          <button className={`wg-chip${filter === 'all' ? ' on' : ''}`} onClick={() => setFilter('all')}>
            <span>{t('wg.busAll')}</span>
          </button>
          {data.busGroups.map((g) => (
            <button key={g.type} className={`wg-chip${filter === g.type ? ' on' : ''}`} onClick={() => setFilter(g.type)}>
              <i className="wg-swatch" style={{ background: colorOf(g.type) }} />
              <span>{g.type}</span>
              <small className="muted">({g.totalDevices})</small>
            </button>
          ))}
          {data.ioBoards.length > 0 && (
            <button className={`wg-chip${filter === 'io' ? ' on' : ''}`} onClick={() => setFilter('io')}>
              <i className="wg-swatch" style={{ background: colorOf('DI') }} />
              <span>{t('wg.ioTab')}</span>
              <small className="muted">({data.ioBoards.reduce((s, b) => s + b.inputCount + b.outputCount, 0)})</small>
            </button>
          )}
          {data.harnesses.length > 0 && (
            <button className={`wg-chip${filter === 'harness' ? ' on' : ''}`} onClick={() => setFilter('harness')}>
              <i className="wg-swatch" style={{ background: colorOf('LINE') }} />
              <span>{t('wg.harnessTab')}</span>
              <small className="muted">({data.harnesses.length})</small>
            </button>
          )}
        </div>
        <span className="grow" />
        <label className="check small">
          <input type="checkbox" checked={showLabels} onChange={(e) => setShowLabels(e.target.checked)} />
          <span>{t('wg.labels')}</span>
        </label>
        <span className="muted small">{t('wg.hint')}</span>
      </div>

      {fromPort && (
        <div className="wg-banner">
          <span>{t('wg.connecting', { port: fromPort.label, type: fromPort.type })}</span>
          <button className="ghost small" onClick={() => setFromPort(null)}>{t('wizard.cancel')}</button>
        </div>
      )}

      {confirmAction && (
        <div className="wg-banner">
          <span>{confirmAction.label}</span>
          <button className="ghost danger small" onClick={confirmAction.run}>{t('wir.disconnect')}</button>
          <button className="ghost small" onClick={() => setConfirmAction(null)}>{t('ck.close')}</button>
        </div>
      )}

      {data.busGroups.length === 0 && data.ioBoards.length === 0 && data.harnesses.length === 0 ? (
        <p className="empty">{t('wir.none')}</p>
      ) : (
        <div className="wg-deck">
          {showBuses.map((group) => (
            <article key={group.type} className="wg-bus-card">
              <header className="wg-bus-head">
                <span className="wg-swatch" style={{ background: colorOf(group.type) }} />
                <strong>{group.type}</strong>
                <span className="wg-topo-badge">{t(`wg.topo.${group.topo}` as Key)}</span>
                <span className="grow" />
                <span className="muted small">{t('wg.groupMeta', { ch: group.channels.length, dev: group.totalDevices })}</span>
              </header>
              <div className="wg-bus-canvas">
                <BusGroupSvg
                  group={group}
                  showLabels={showLabels}
                  selectedModId={selected}
                  flaggedPorts={flaggedPorts}
                  fromPort={fromPort}
                  onSelectMod={(id) => select(id)}
                  onPortClick={onPortClick}
                  onDisconnectPort={askDisconnectPort}
                  onUnlinkPair={askUnlinkPair}
                />
              </div>
            </article>
          ))}

          {showIo && data.ioBoards.map((board) => (
            <article key={board.id} className="wg-bus-card wg-io-card">
              <header className="wg-bus-head">
                <span className="wg-swatch" style={{ background: colorOf('DI') }} />
                <strong>{board.name}</strong>
                <span className="wg-topo-badge">{t('wg.topo.io')}</span>
                <span className="grow" />
                <span className="muted small">{t('wg.ioMeta', { ins: board.inputCount, outs: board.outputCount })}</span>
              </header>
              <div className="wg-bus-canvas">
                <IoBoardSvg
                  board={board}
                  showLabels={showLabels}
                  selectedModId={selected}
                  flaggedPorts={flaggedPorts}
                  fromPort={fromPort}
                  onSelectMod={(id) => select(id)}
                  onPortClick={onPortClick}
                  onUnlink={askUnlinkPair}
                />
              </div>
            </article>
          ))}

          {showHarness && data.harnesses.length > 0 && (
            <article className="wg-bus-card wg-p2p-card">
              <header className="wg-bus-head">
                <span className="wg-swatch" style={{ background: colorOf('LINE') }} />
                <strong>{t('wg.p2pGroup')}</strong>
                <span className="grow" />
                <span className="muted small">{t('wir.links', { n: data.harnesses.reduce((s, h) => s + h.links.length, 0) })}</span>
              </header>
              <div className="wg-p2p-grid">
                {data.harnesses.map((h) => (
                  <div key={h.key} className="wg-harness-card">
                    <button className="link" onClick={() => select(idOf(h.a))}>{nameOf(h.a.comp)}</button>
                    <div className="wg-harness-lines">
                      {h.links.map(({ link: l, portA, portB }) => (
                        <button
                          key={`${l.a.iface.interface_uuid}|${l.b.iface.interface_uuid}`}
                          className={`wg-harness-wire${l.reciprocal ? '' : ' bad'}`}
                          style={{ borderColor: colorOf(l.a.iface.type) }}
                          title={`${portLabel(l.a)} ↔ ${portLabel(l.b)}`}
                          onClick={() => askUnlinkPair(l.a, l.b)}
                        >
                          <span>{portA === portB ? portA : `${portA}↔${portB}`}</span>
                        </button>
                      ))}
                    </div>
                    <button className="link" onClick={() => select(idOf(h.b))}>{nameOf(h.b.comp)}</button>
                  </div>
                ))}
              </div>
            </article>
          )}
        </div>
      )}
    </section>
  );
}
