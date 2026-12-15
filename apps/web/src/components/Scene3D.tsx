/** The 3D layout view (three.js, loaded only when opened). */
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { LayoutItem, SafetyBox } from '@amr/core';
import { useT } from '../i18n';
import { idOf } from '../store';

const rad = (d: number) => (d * Math.PI) / 180;
const css = (name: string, fallback: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

/**
 * The same geometry as the plan views, in 3D: vehicle frame x forward, y left, z up (three.js is y-up, so the scene
 * is rotated). Shapes are centred on each module's pose; lidar fields of view are drawn as flat sectors at the sensor.
 */
const NO_BOXES: SafetyBox[] = [];

export function Scene3D({ items, boxes = NO_BOXES, selected, realFov = false, onPick, onOpen }: { items: LayoutItem[]; boxes?: SafetyBox[]; selected: string | null; realFov?: boolean; onPick: (id: string) => void; onOpen: (id: string) => void }) {
  const t = useT();
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const pick = useRef(onPick), open = useRef(onOpen);
  pick.current = onPick; open.current = onOpen;
  // Selecting a module only recolours it: the scene (WebGL context, camera, controls) is built once per set of items.
  const painted = useRef<{ mesh: THREE.Mesh; id: string; base: THREE.Color }[]>([]);
  const accentRef = useRef<THREE.Color | null>(null);
  const chosen = useRef(selected);
  chosen.current = selected;
  const paint = (id: string | null) => {
    for (const m of painted.current) (m.mesh.material as THREE.MeshStandardMaterial).color.copy(id === m.id && accentRef.current ? accentRef.current : m.base);
  };

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (err) {
      setFailed((err as Error).message); // lint-allow: message (the browser's own WebGL error, shown inside a translated sentence)
      return;
    }
    renderer.setPixelRatio(window.devicePixelRatio);
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const world = new THREE.Group();
    world.rotation.x = -Math.PI / 2; // vehicle z up → three.js y up
    scene.add(world);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 2.2));
    const sun = new THREE.DirectionalLight(0xffffff, 1.4);
    sun.position.set(1500, 3000, 2000);
    scene.add(sun);

    const accent = new THREE.Color(css('--accent', '#1f5fd1'));
    accentRef.current = accent;
    const muted = new THREE.Color(css('--muted', '#667085'));
    const meshes: { mesh: THREE.Mesh; id: string; base: THREE.Color }[] = [];
    painted.current = meshes;
    let extent = 500;
    for (const it of items) {
      const s = it.shape;
      const id = idOf(it.module);
      const isBody = it.type === 'chassis';
      const isWheel = it.type === 'driveWheel';
      const base = isBody ? muted.clone() : isWheel ? new THREE.Color('#272b33') : new THREE.Color().setHSL((hash(it.type) % 360) / 360, 0.45, 0.55);
      const material = new THREE.MeshStandardMaterial({
        color: base.clone(),
        transparent: isBody, opacity: isBody ? 0.22 : it.enabled ? 1 : 0.35,
      });
      let geom: THREE.BufferGeometry;
      if (isWheel && (it.wheelRadius || s)) {
        const r = it.wheelRadius ?? (s ? Math.max(s.l, s.h) / 2 : 50);
        const tread = s ? Math.min(s.w, s.l) : r * 0.5;
        geom = new THREE.CylinderGeometry(r, r, tread || r * 0.5, 28);
      } else if (!s) geom = new THREE.SphereGeometry(12);
      else if (s.kind === 'box') geom = new THREE.BoxGeometry(s.l || 1, s.w || 1, s.h || 1);
      else if (s.kind === 'cylinder') { geom = new THREE.CylinderGeometry(s.l / 2, s.l / 2, s.h || 1, 24); geom.rotateX(Math.PI / 2); }
      else geom = new THREE.SphereGeometry(s.l / 2 || 6, 16, 12);
      const mesh = new THREE.Mesh(geom, material);
      const off = it.boxOffset;
      mesh.position.set(it.pose.x + (off?.x ?? 0), it.pose.y + (off?.y ?? 0), it.pose.z + (off?.z ?? 0));
      mesh.rotation.set(rad(it.pose.roll), rad(it.pose.pitch), rad(it.pose.yaw), 'ZYX');
      world.add(mesh);
      if (isBody) {
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geom), new THREE.LineBasicMaterial({ color: muted }));
        edges.position.copy(mesh.position);
        edges.rotation.copy(mesh.rotation);
        world.add(edges);
      }
      meshes.push({ mesh, id, base });
      extent = Math.max(extent, Math.abs(it.pose.x) + (s?.l ?? 0), Math.abs(it.pose.y) + (s?.w ?? 0));
      if (it.fov && it.enabled) {
        const f = it.fov;
        const known = f.range90 ?? f.range10;
        const r = realFov && known ? Math.min(known, extent * 6) : extent * 0.95;
        const inverted = Math.abs(Math.abs(((it.pose.roll % 360) + 540) % 360 - 180)) < 45;
        const rawFrom = f.usedStart ?? f.start, rawTo = f.usedEnd ?? f.end;
        const from = inverted ? -rawTo : rawFrom, to = inverted ? -rawFrom : rawTo;
        const sector = new THREE.Mesh(
          new THREE.CircleGeometry(r, 48, rad(it.pose.yaw + from), rad(to - from)),
          new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: known ? 0.14 : 0.08, side: THREE.DoubleSide, depthWrite: false }),
        );
        sector.position.set(it.pose.x, it.pose.y, it.pose.z);
        world.add(sector);
      }
    }
    // obstacle-avoidance box: a faint volume with dashed edges, not pickable
    const warn = new THREE.Color(css('--warning', '#a15c00'));
    for (const b of boxes) {
      const geom = new THREE.BoxGeometry(b.length, b.width, b.height);
      const vol = new THREE.Mesh(geom, new THREE.MeshBasicMaterial({ color: warn, transparent: true, opacity: 0.06, depthWrite: false }));
      vol.position.set(b.center.x, b.center.y, b.center.z);
      world.add(vol);
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geom), new THREE.LineDashedMaterial({ color: warn, dashSize: 40, gapSize: 25 }));
      edges.computeLineDistances();
      edges.position.copy(vol.position);
      world.add(edges);
      extent = Math.max(extent, Math.abs(b.center.x) + b.length / 2, Math.abs(b.center.y) + b.width / 2);
    }
    const grid = new THREE.GridHelper(extent * 4, 20, muted, muted);
    (grid.material as THREE.Material).opacity = 0.25;
    (grid.material as THREE.Material).transparent = true;
    scene.add(grid);

    const camera = new THREE.PerspectiveCamera(40, 1, 10, extent * 40);
    camera.position.set(-extent * 1.6, extent * 1.4, extent * 1.6);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, 0);

    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const ray = new THREE.Raycaster();
    const hit = (e: MouseEvent) => {
      const r = renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      const found = ray.intersectObjects(meshes.map((m) => m.mesh))[0];
      return found ? meshes.find((m) => m.mesh === found.object)?.id : undefined;
    };
    let down = { x: 0, y: 0 };
    const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; };
    const onUp = (e: PointerEvent) => { if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 4) { const id = hit(e); if (id) pick.current(id); } };
    const onDbl = (e: MouseEvent) => { const id = hit(e); if (id) open.current(id); };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);
    renderer.domElement.addEventListener('dblclick', onDbl);

    paint(chosen.current);
    let frame = 0;
    const loop = () => { controls.update(); renderer.render(scene, camera); frame = requestAnimationFrame(loop); };
    loop();
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('dblclick', onDbl);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose?.();
      });
      renderer.dispose();
      el.removeChild(renderer.domElement);
      painted.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- selection is applied by the effect below, without a rebuild
  }, [items, boxes, realFov]);
  useEffect(() => paint(selected), [selected]); // eslint-disable-line react-hooks/exhaustive-deps

  if (failed) return <p className="empty">{t('lay.failed3d', { msg: failed })}</p>;
  return <div ref={host} className="scene3d" data-testid="scene3d" />;
}

function hash(s: string): number {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}
