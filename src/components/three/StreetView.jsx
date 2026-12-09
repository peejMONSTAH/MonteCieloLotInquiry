import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { toWorld } from './world';
import { ENTRANCE_LEAD, keepRight } from './Entrance';
import { METERS_PER_UNIT } from '../../lib/navigation';

// Street view: walk the route at eye height, from the main gate to the lot.
// Prototype: the walk always starts at the gate. With real surveyed coordinates, the start can
// become the visitor's GPS position (navigator.geolocation), snapped to the nearest path.

const EYE = 1.6 / METERS_PER_UNIT; // eye height, in map units
const WALK = 1.4 / METERS_PER_UNIT; // walking pace, map units a second
const STOP_SHORT = 7; // stop a few steps before the lot, so it stands in front of you
export const SPEEDS = [1, 2, 4, 8];
export const newWalk = () => ({ t: 0, playing: true, speed: 4, yaw: 0, pitch: 0, snap: true });

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// The route as a polyline in world units, measured along its length.
export function routePath(route) {
  const main = keepRight(route.points.map(([x, y]) => toWorld(x, y)));
  // Routes from the gate start out on the highway, at the entrance lane, and drive in.
  const fromGate = Math.hypot(main[0][0] - 6.5, main[0][1] + 392) < 4;
  const points = fromGate ? [...ENTRANCE_LEAD, ...main] : main;
  const along = [0];
  for (let i = 1; i < points.length; i += 1) {
    along.push(along[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  const total = along.at(-1);
  // Stop on the path beside the lot (where the last leg steps onto the grass) and face it.
  const stop = route.walk && along.length > 2 ? along.at(-2) - 1 : total - STOP_SHORT;
  const at = (d) => {
    const dist = THREE.MathUtils.clamp(d, 0, total);
    let i = 1;
    while (i < along.length - 1 && along[i] < dist) i += 1;
    const span = along[i] - along[i - 1] || 1;
    const k = (dist - along[i - 1]) / span;
    return [points[i - 1][0] + (points[i][0] - points[i - 1][0]) * k, points[i - 1][1] + (points[i][1] - points[i - 1][1]) * k];
  };
  // Averaging nearby points rounds the corners, so the walk turns instead of snapping.
  const soft = (d, spread) => {
    let x = 0;
    let z = 0;
    for (let j = -3; j <= 3; j += 1) {
      const [px, pz] = at(d + j * spread);
      x += px; z += pz;
    }
    return [x / 7, z / 7];
  };
  const lead = fromGate ? along[ENTRANCE_LEAD.length] : 0;
  return { at, soft, total, lead, length: Math.max(1, stop) };
}

// Drives the camera along the route. `walk` is a shared, mutable state the overlay controls.
export function StreetCamera({ route, walk, onProgress }) {
  const { camera, controls } = useThree();
  const path = useMemo(() => routePath(route), [route]);
  const heading = useRef(new THREE.Vector3());
  const reported = useRef(-1);
  const sinceReport = useRef(0);

  useEffect(() => {
    const { fov, near } = camera;
    camera.fov = 64;
    camera.near = 0.2;
    camera.updateProjectionMatrix();
    return () => {
      camera.fov = fov;
      camera.near = near;
      camera.updateProjectionMatrix();
      // Leave the map controls looking where the walker was looking, for a smooth way out.
      if (controls) controls.target.copy(camera.position).addScaledVector(heading.current, 40).setY(0);
    };
  }, [camera, controls]);

  useFrame((_, delta) => {
    const s = walk.current;
    if (s.playing && s.t < 1) {
      s.t = Math.min(1, s.t + (delta * WALK * s.speed) / path.length);
      if (s.t >= 1) s.playing = false;
    }
    const d = s.t * path.length;
    const [ex, ez] = path.soft(d, 1.5);
    const [ax, az] = path.soft(d + 16, 4);
    const want = new THREE.Vector3(ax - ex, 0, az - ez).normalize();
    if (s.snap || heading.current.lengthSq() === 0) {
      heading.current.copy(want);
      s.snap = false;
    } else {
      heading.current.lerp(want, 1 - Math.exp(-delta * 4)).normalize();
    }
    const yaw = Math.atan2(heading.current.x, heading.current.z) + s.yaw;
    const pitch = -0.05 + s.pitch;
    const bob = s.playing && !reducedMotion() ? Math.sin(d * 0.9) * 0.06 : 0;
    camera.position.set(ex, EYE + bob, ez);
    camera.lookAt(ex + Math.sin(yaw) * Math.cos(pitch) * 10, EYE + Math.sin(pitch) * 10, ez + Math.cos(yaw) * Math.cos(pitch) * 10);

    sinceReport.current += delta;
    if (sinceReport.current > 0.1 && reported.current !== s.t) {
      sinceReport.current = 0;
      reported.current = s.t;
      onProgress(s.t, s.playing);
    }
  });

  return null;
}

// Arrows painted along the path, flowing towards the lot: the route as you would see it on the ground.
function arrowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  g.fillStyle = 'rgba(20, 48, 42, 0.62)';
  g.fillRect(6, 0, 52, 128);
  g.strokeStyle = '#e8cd96';
  g.lineWidth = 9;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(16, 78);
  g.lineTo(32, 50);
  g.lineTo(48, 78);
  g.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const RIBBON = 3.2; // 1.6 m wide

export function StreetArrows({ route }) {
  const path = useMemo(() => routePath(route), [route]);
  const texture = useMemo(arrowTexture, []);
  const geometry = useMemo(() => {
    const end = path.total - 1.5;
    const count = Math.max(2, Math.ceil(end));
    const position = [];
    const uv = [];
    const index = [];
    for (let i = 0; i <= count; i += 1) {
      const d = (i / count) * end;
      const [x, z] = path.soft(d, 1.2);
      const [x0, z0] = path.soft(d - 1, 1.2);
      const [x1, z1] = path.soft(d + 1, 1.2);
      const len = Math.hypot(x1 - x0, z1 - z0) || 1;
      const nx = -(z1 - z0) / len;
      const nz = (x1 - x0) / len;
      position.push(x + nx * RIBBON / 2, 0, z + nz * RIBBON / 2, x - nx * RIBBON / 2, 0, z - nz * RIBBON / 2);
      uv.push(0, d / 5, 1, d / 5);
      if (i > 0) {
        const a = (i - 1) * 2;
        index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(index);
    return geo;
  }, [path]);
  useEffect(() => () => { geometry.dispose(); texture.dispose(); }, [geometry, texture]);
  useFrame((_, delta) => {
    if (!reducedMotion()) texture.offset.y -= delta * 0.5;
  });
  return (
    <mesh geometry={geometry} position-y={0.22} renderOrder={5} raycast={() => null}>
      <meshBasicMaterial map={texture} transparent depthWrite={false} side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
}

const icon = { width: 18, height: 18, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };

// The street-view controls over the map: the current instruction, play and scrub, speed, exit.
export function StreetOverlay({ route, lot, walk, progress, playing, onExit, onChange }) {
  const steps = route.steps;
  const path = useMemo(() => routePath(route), [route]);
  // Which step the walker is on: the steps' distances, as shares of the whole route.
  // Share of the route itself walked (the drive in from the highway counts as the first step).
  const done = Math.max(0, (progress * path.length - path.lead) / (path.total - path.lead));
  const total = steps.reduce((sum, step) => sum + (step.distance ?? 0), 0) || 1;
  let index = steps.length - 1;
  if (progress < 1) {
    let sum = 0;
    index = steps.findIndex((step) => {
      sum += step.distance ?? 0;
      return step.distance != null && sum / total > done;
    });
    if (index < 0) index = steps.length - 1;
  }
  const arrived = progress >= 1;
  const left = Math.max(0, Math.round(route.meters * (1 - done)));

  const set = (patch) => {
    Object.assign(walk.current, patch);
    onChange();
  };

  useEffect(() => {
    const onKey = (event) => {
      if (event.target.closest?.('input, textarea, select')) return;
      if (event.key === 'Escape') onExit();
      else if (event.key === ' ') { event.preventDefault(); set({ playing: walk.current.t >= 1 ? true : !walk.current.playing, t: walk.current.t >= 1 ? 0 : walk.current.t }); }
      else if (event.key === 'ArrowLeft') walk.current.yaw += 0.25;
      else if (event.key === 'ArrowRight') walk.current.yaw -= 0.25;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const speed = walk.current.speed;
  return (
    <>
      <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex justify-center sm:inset-x-5 sm:top-5">
        <div className="glass pointer-events-auto w-full max-w-xl animate-fade rounded-2xl px-5 py-4" aria-live="polite">
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow">Street view · {arrived ? 'Arrived' : `Step ${index + 1} of ${steps.length}`}</p>
            <p className="text-sm tabular-nums text-muted">{arrived ? `Lot ${lot.id}` : `${left} m to go`}</p>
          </div>
          <p className="mt-1.5 font-display text-xl leading-snug text-canopy sm:text-2xl">
            {arrived ? `You have arrived at Lot ${lot.id}.` : steps[index].text}
          </p>
        </div>
      </div>

      <div className="absolute inset-x-3 bottom-3 z-10 flex flex-col items-center gap-2 sm:inset-x-5 sm:bottom-5">
        <div className="glass flex w-full max-w-xl items-center gap-2 rounded-2xl p-2" role="group" aria-label="Street view controls">
          <button type="button" className="map-control !h-11 !w-11 shrink-0 rounded-xl bg-canopy text-ivory hover:bg-forest"
            aria-label={arrived ? 'Walk again' : playing ? 'Pause' : 'Walk'}
            onClick={() => (arrived ? set({ t: 0, playing: true, snap: true }) : set({ playing: !playing }))}>
            {arrived
              ? <svg {...icon}><path d="M3.5 6.5A5 5 0 1 1 3 9.5" /><path d="M3 3v3.5h3.5" /></svg>
              : playing
                ? <svg {...icon}><path d="M5.5 3.5v9M10.5 3.5v9" /></svg>
                : <svg {...icon}><path d="M5 3.2v9.6L12.5 8Z" fill="currentColor" /></svg>}
          </button>
          <input type="range" min="0" max="1000" value={Math.round(progress * 1000)} aria-label="Position along the route"
            className="street-range min-w-0 flex-1" onChange={(event) => set({ t: Number(event.target.value) / 1000, snap: true })} />
          <button type="button" className="map-control !h-11 !w-auto shrink-0 rounded-xl px-3 text-sm font-semibold tabular-nums"
            aria-label={`Walking speed ${speed} times. Change speed`}
            onClick={() => set({ speed: SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length] })}>
            {speed}×
          </button>
          <button type="button" className="map-control !h-11 !w-auto shrink-0 rounded-xl px-3 text-sm font-semibold" onClick={onExit}>
            Exit
          </button>
        </div>
        <p className="glass rounded-full px-3 py-1 text-center text-[11px] text-muted">
          Prototype: the walk starts at the main gate. With GPS, it will start from where you stand. Drag to look around.
        </p>
      </div>
    </>
  );
}
