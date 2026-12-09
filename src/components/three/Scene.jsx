import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useFrame, useThree } from '@react-three/fiber';
import { StreetArrows, StreetCamera } from './StreetView';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import Entrance, { ENTRANCE_SIGN, keepRight } from './Entrance';
import { RoadKerbs } from './Kerbs';
import { addGrain, Field, NATURAL_GROUND, SKY, SkyDome } from './realism';
import { Html, Line, MapControls } from '@react-three/drei';
import * as THREE from 'three';
import { BLOCK_BOUNDS, MAP, ROUNDABOUT, STATUS } from '../../constants';
import { isApartment } from '../../lib/apartment';
import { GATE } from '../../lib/navigation';
import CemeteryGrounds, { treeCanopies } from '../CemeteryGrounds';
import BlockFurniture from './BlockFurniture';
import Chapel from './Chapel';
import { SLAB_HEIGHT, WALL, lotFootprint, nichePlacement, toWorld, wallFrame } from './world';

const BRASS = new THREE.Color('#b48a45');
const WHITE = new THREE.Color('#ffffff');
const DIM = new THREE.Color(NATURAL_GROUND.turf);
const LAWN = new THREE.Color('#7f9e66');
const STATUS_COLORS = Object.fromEntries(Object.entries(STATUS).map(([key, { color }]) => [key, new THREE.Color(color)]));
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const unitBox = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
const noRaycast = () => null;

function hash(text) {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

function lotColor(lot, view, target) {
  if (lot.id === view.selectedId) return target.copy(BRASS);
  // Status colours blended into lawn, with a little lot-to-lot variation, like real turf.
  target.copy(STATUS_COLORS[lot.status]).lerp(LAWN, 0.14).multiplyScalar(0.96 + 0.06 * ((hash(lot.id) % 100) / 100));
  if (lot.id === view.hoverLotId || lot.section === view.hoverBlock) return target.lerp(WHITE, 0.4);
  if (!view.filters.has(lot.status)) return target.lerp(DIM, 0.75);
  if (view.block && lot.section !== view.block) return target.lerp(DIM, 0.45);
  return target;
}

// ─── Ground ──────────────────────────────────────────────────────────────────

// The 2D map artwork, without trees (they stand in 3D), rasterized as the ground texture.
function useGroundTexture() {
  const gl = useThree((state) => state.gl);
  const [texture, setTexture] = useState(null);
  useEffect(() => {
    const scale = Math.min(4, Math.floor(gl.capabilities.maxTextureSize / MAP.height));
    const hideGroundLabels = import.meta.env.DEV
      && new URLSearchParams(window.location.search).has('capture-hide-ground-labels');
    const markup = renderToStaticMarkup(
      <svg xmlns="http://www.w3.org/2000/svg" width={MAP.width * scale} height={MAP.height * scale}
        viewBox={`0 0 ${MAP.width} ${MAP.height}`} fontFamily="'Source Sans 3', Arial, sans-serif">
        <CemeteryGrounds showRoads showTrees={false} showLabels={!hideGroundLabels} palette={NATURAL_GROUND} showGate={false} />
      </svg>,
    );
    const url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml' }));
    const image = new Image();
    let made = null;
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = MAP.width * scale;
      canvas.height = MAP.height * scale;
      canvas.getContext('2d').drawImage(image, 0, 0);
      addGrain(canvas, 256); // grass and concrete grain, painted once
      URL.revokeObjectURL(url);
      made = new THREE.CanvasTexture(canvas);
      made.colorSpace = THREE.SRGBColorSpace;
      made.anisotropy = gl.capabilities.getMaxAnisotropy();
      setTexture(made);
    };
    image.src = url;
    return () => { image.onload = null; made?.dispose(); };
  }, [gl]);
  return texture;
}

function Ground() {
  const texture = useGroundTexture();
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[MAP.width, MAP.height]} />
        <meshLambertMaterial key={texture ? 'textured' : 'plain'} map={texture} color={texture ? '#ffffff' : NATURAL_GROUND.turf} />
      </mesh>
      {/* Lawn beyond the grounds, out to the horizon. */}
      <group position-y={-0.55}><Field /></group>
    </group>
  );
}

// ─── Lots ────────────────────────────────────────────────────────────────────

// One instanced mesh of pickable lots. `place` sets each instance's transform.
function LotInstances({ lots, view, place, geometry, onHover, onPick, castShadow }) {
  const mesh = useRef(null);
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    lots.forEach((lot, index) => {
      place(lot, dummy, lot.id === view.selectedId, lot.id === view.hoverLotId);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(index, dummy.matrix);
      mesh.current.setColorAt(index, lotColor(lot, view, color));
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.instanceColor.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [lots, view, place]);

  return (
    <instancedMesh ref={mesh} args={[geometry, null, lots.length]} castShadow={castShadow} receiveShadow
      onPointerMove={(event) => { event.stopPropagation(); onHover(lots[event.instanceId]); }}
      onPointerOut={() => onHover(null)}
      onClick={(event) => {
        event.stopPropagation();
        if (event.delta < 6) onPick(lots[event.instanceId]);
      }}>
      <meshLambertMaterial />
    </instancedMesh>
  );
}

function placeSlab(lot, dummy, selected, hovered) {
  const { x, z, width, depth } = lotFootprint(lot);
  const height = selected ? SLAB_HEIGHT * 2.4 : hovered ? SLAB_HEIGHT * 1.7 : SLAB_HEIGHT;
  dummy.position.set(x, 0, z);
  dummy.scale.set(Math.max(0.5, width - 0.8), height, Math.max(0.5, depth - 0.8));
}

function placeNiche(lot, dummy, selected, hovered) {
  const { x, y, z, side, width, height } = nichePlacement(lot);
  const out = selected ? 0.9 : hovered ? 0.45 : 0;
  dummy.position.set(x + side * out, y - height / 2, z);
  dummy.scale.set(0.5 + out, height, width);
}

// Granite markers on lots with at least one interment, at the lot's north edge.
const markerGeometry = new RoundedBoxGeometry(1, 1, 1, 2, 0.12).translate(0, 0.5, 0);
const GRANITE = ['#8f9293', '#a8a49c', '#6f7275', '#bfb9ae', '#5a5e61', '#9c968c'].map((hex) => new THREE.Color(hex));

function Headstones({ lots }) {
  const mesh = useRef(null);
  const marked = useMemo(() => lots.filter((lot) => lot.interments > 0 && !isApartment(lot.section)), [lots]);
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    marked.forEach((lot, index) => {
      const { x, z, width, depth } = lotFootprint(lot);
      const h = hash(lot.id);
      dummy.position.set(x, SLAB_HEIGHT, z - depth / 2 + 1.2);
      dummy.rotation.set(0, ((h % 11) - 5) * 0.008, 0); // set by hand, never perfectly square
      dummy.scale.set(Math.min(2.6, width * 0.45), 1.2 + lot.interments * 0.12, 0.45);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(index, dummy.matrix);
      mesh.current.setColorAt(index, GRANITE[h % GRANITE.length]);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  }, [marked]);
  return (
    <instancedMesh ref={mesh} args={[markerGeometry, null, marked.length]} castShadow receiveShadow raycast={noRaycast}>
      <meshLambertMaterial />
    </instancedMesh>
  );
}

// ─── Niche walls ─────────────────────────────────────────────────────────────

function ApartmentWall({ section }) {
  const frame = wallFrame(section);
  const z = (frame.north + frame.south) / 2;
  const top = frame.height;
  return (
    <group position={[frame.x, 0, z]}>
      <mesh position={[0, WALL.plinth / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[WALL.thickness + 1.2, WALL.plinth, frame.length + 1.2]} />
        <meshLambertMaterial color="#ddd8ce" />
      </mesh>
      <mesh position={[0, top / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[WALL.thickness, top, frame.length]} />
        <meshLambertMaterial color="#eeebe4" />
      </mesh>
      <mesh position={[0, top + WALL.roof / 2, 0]} castShadow>
        <boxGeometry args={[WALL.thickness + WALL.overhang * 2, WALL.roof, frame.length + WALL.overhang * 2]} />
        <meshLambertMaterial color="#f7f5f0" />
      </mesh>
      {/* Dark recesses behind every niche door, so empty doors read as openings. */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (WALL.thickness / 2 + 0.01), WALL.plinth + (frame.levels * WALL.level) / 2, 0]}
          rotation-y={side * Math.PI / 2} raycast={noRaycast}>
          <planeGeometry args={[frame.length, frame.levels * WALL.level]} />
          <meshLambertMaterial color="#e3dfd6" />
        </mesh>
      ))}
    </group>
  );
}

// ─── Scenery ─────────────────────────────────────────────────────────────────

const trunkGeometry = new THREE.CylinderGeometry(0.22, 0.42, 1, 7).translate(0, 0.5, 0);
// An irregular, smooth canopy lobe: a sphere pushed in and out by a fixed pattern.
const canopyGeometry = (() => {
  const geometry = mergeVertices(new THREE.IcosahedronGeometry(1, 2));
  const p = geometry.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 1) {
    v.fromBufferAttribute(p, i);
    const bump = 1 + 0.09 * (Math.sin(v.x * 5.1) + Math.sin(v.y * 4.3 + 1) + Math.sin(v.z * 6.7 + 2));
    v.multiplyScalar(bump);
    v.y *= v.y < 0 ? 0.7 : 1; // flatter underside
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  return geometry;
})();
// Each tree is a cluster of lobes: [offset x, y, z, scale] as shares of its radius.
const LOBES = [[0, 0.1, 0, 1], [0.48, -0.12, 0.2, 0.72], [-0.42, -0.08, -0.25, 0.7], [0.05, 0.42, -0.1, 0.62]];
const GREENS = ['#5b7d4c', '#69895a', '#4d6e45', '#77935f', '#60824f'].map((hex) => new THREE.Color(hex));

function Trees() {
  const trunks = useRef(null);
  const canopies = useRef(null);
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    treeCanopies.forEach(([mx, my, radius], index) => {
      const [x, z] = toWorld(mx, my);
      const r = radius * 0.8;
      const trunk = Math.max(2.4, r * 0.8);
      dummy.position.set(x, 0, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(Math.max(1, r / 5), trunk, Math.max(1, r / 5));
      dummy.updateMatrix();
      trunks.current.setMatrixAt(index, dummy.matrix);
      const turn = index * 1.7;
      LOBES.forEach(([ox, oy, oz, k], lobe) => {
        const c = Math.cos(turn);
        const sn = Math.sin(turn);
        dummy.position.set(x + (ox * c - oz * sn) * r, trunk + r * (0.7 + oy), z + (ox * sn + oz * c) * r);
        dummy.rotation.set(0, turn + lobe, 0);
        dummy.scale.setScalar(r * k);
        dummy.updateMatrix();
        canopies.current.setMatrixAt(index * LOBES.length + lobe, dummy.matrix);
        color.copy(GREENS[(index + lobe) % GREENS.length]).multiplyScalar(lobe === 3 ? 1.12 : 1);
        canopies.current.setColorAt(index * LOBES.length + lobe, color);
      });
    });
    trunks.current.instanceMatrix.needsUpdate = true;
    canopies.current.instanceMatrix.needsUpdate = true;
    canopies.current.instanceColor.needsUpdate = true;
  }, []);
  return (
    <group>
      <instancedMesh ref={trunks} args={[trunkGeometry, null, treeCanopies.length]} castShadow raycast={noRaycast}>
        <meshLambertMaterial color="#5e4b3a" />
      </instancedMesh>
      <instancedMesh ref={canopies} args={[canopyGeometry, null, treeCanopies.length * LOBES.length]} castShadow receiveShadow raycast={noRaycast}>
        <meshLambertMaterial />
      </instancedMesh>
    </group>
  );
}

const BUILDINGS = [[52, 73, 83, 105, 9], [198, 51, 213, 65, 7], [213, 63, 227, 84, 8], [227, 75, 243, 91, 7], [239, 44, 257, 60, 7], [455, 142, 485, 169, 10]];

function Buildings() {
  return BUILDINGS.map(([left, top, right, bottom, height]) => {
    const [x, z] = toWorld((left + right) / 2, (top + bottom) / 2);
    const w = right - left;
    const d = bottom - top;
    return (
      <group key={`${left},${top}`} position={[x, 0, z]}>
        <mesh position={[0, height / 2, 0]} castShadow receiveShadow raycast={noRaycast}>
          <boxGeometry args={[w, height, d]} />
          <meshLambertMaterial color="#f3eee4" />
        </mesh>
        <mesh position={[0, height + 0.4, 0]} castShadow raycast={noRaycast}>
          <boxGeometry args={[w + 1.6, 0.8, d + 1.6]} />
          <meshLambertMaterial color="#cdbfa6" />
        </mesh>
      </group>
    );
  });
}


// ─── Labels and markers ──────────────────────────────────────────────────────

function BlockLabels({ frames, block, onSelect }) {
  return Object.entries(frames).map(([name, frame]) => {
    if (name === block) return null;
    const [x, z] = toWorld((frame.left + frame.right) / 2, (frame.top + frame.bottom) / 2);
    const y = isApartment(name) ? wallFrame(name).height + 4 : 3;
    return (
      <Html key={name} position={[x, y, z]} center zIndexRange={[8, 1]}>
        <button type="button" aria-label={`Block ${name}`} onClick={() => onSelect(name)}
          className={`select-none whitespace-nowrap rounded-lg bg-white font-semibold text-canopy shadow-[0_1px_4px_rgb(20_48_42/0.3)] transition hover:-translate-y-0.5 hover:bg-canopy hover:text-ivory ${block ? 'px-1.5 py-0.5 text-[11px] opacity-80' : 'px-2 py-1 text-[13px]'}`}>
          {name}
        </button>
      </Html>
    );
  });
}

// A brass marker floating over the selected lot or niche.
function Beacon({ position, ground }) {
  const marker = useRef(null);
  const ring = useRef(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    marker.current.position.y = position[1] + 6 + Math.sin(t * 2.2) * 0.6;
    marker.current.rotation.y = t * 1.2;
    const pulse = (t * 0.6) % 1;
    ring.current.scale.setScalar(2 + pulse * 6);
    ring.current.material.opacity = 0.55 * (1 - pulse);
  });
  return (
    <group>
      <mesh ref={marker} position={position} raycast={noRaycast}>
        <octahedronGeometry args={[1.5, 0]} />
        <meshLambertMaterial color="#c9a96e" emissive="#6b4f1f" />
      </mesh>
      <mesh ref={ring} position={[position[0], ground + 0.08, position[2]]} rotation-x={-Math.PI / 2} raycast={noRaycast}>
        <ringGeometry args={[0.8, 1, 48]} />
        <meshBasicMaterial color="#c9a96e" transparent depthWrite={false} />
      </mesh>
    </group>
  );
}

function lotAnchor(lot) {
  if (isApartment(lot.section)) {
    const { x, y, z, side } = nichePlacement(lot);
    return { position: [x + side * 2.2, y, z], ground: 0 };
  }
  const { x, z } = lotFootprint(lot);
  return { position: [x, SLAB_HEIGHT * 2.4, z], ground: SLAB_HEIGHT * 2.4 };
}

function Route({ route, lot, street }) {
  const flow = useRef(null);
  const casing = useRef(null);
  const core = useRef(null);
  const walkLine = useRef(null);
  const walker = useRef(null);
  const pin = useRef(null);
  const pulse = useRef(null);
  const ROUTE_Y = 1.1;
  const points = useMemo(() => keepRight(route.points.map(([x, y]) => toWorld(x, y)))
    .map(([wx, wz]) => new THREE.Vector3(wx, ROUTE_Y, wz)), [route]);
  const main = route.walk ? points.slice(0, -1) : points;
  const walk = route.walk ? points.slice(-2) : null;
  const curve = useMemo(() => {
    const path = new THREE.CurvePath();
    for (let i = 1; i < points.length; i += 1) path.add(new THREE.LineCurve3(points[i - 1], points[i]));
    return path;
  }, [points]);
  const seconds = Math.min(14, Math.max(5, route.length / 90));
  const end = points.at(-1);
  const anchor = lotAnchor(lot);
  const pinBase = isApartment(lot.section) ? [anchor.position[0], anchor.position[1] + 3, anchor.position[2]] : [end.x, 4, end.z];

  // The route is guidance: draw it over trees and walls, casing first, then core, then the flow.
  useLayoutEffect(() => {
    [casing, core, walkLine, flow].forEach((line, index) => {
      if (!line.current) return;
      line.current.material.depthTest = false;
      line.current.renderOrder = 10 + index;
    });
  }, [route, street]);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    if (flow.current) flow.current.material.dashOffset -= delta * 10;
    if (!reducedMotion() && walker.current) walker.current.position.copy(curve.getPointAt((t / seconds) % 1)).setY(ROUTE_Y + 1.4);
    pin.current.position.y = pinBase[1] + Math.sin(t * 2) * 0.7;
    const p = (t * 0.55) % 1;
    pulse.current.scale.setScalar(2 + p * 9);
    pulse.current.material.opacity = 0.5 * (1 - p);
  });

  useEffect(() => {
    if (import.meta.env.DEV) window.__route = points.map((p) => [p.x, p.z]);
  }, [points]);

  const [gx, gz] = toWorld(GATE.x, GATE.y + 6);
  return (
    <group>
      {street ? <StreetArrows route={route} /> : (
        <>
        <Line ref={casing} points={main} color="#ffffff" lineWidth={12} />
        <Line ref={core} points={main} color="#14302a" lineWidth={6} />
        {walk && <Line ref={walkLine} points={walk} color="#14302a" lineWidth={3.5} dashed dashSize={1.2} gapSize={2.4} />}
        <Line ref={flow} points={main} color="#e2c58f" lineWidth={2.2} dashed dashSize={1.6} gapSize={6} transparent />
        </>
      )}
      {!street && <mesh ref={walker} position={points[0]} raycast={noRaycast} renderOrder={20}>
        <sphereGeometry args={[2.6, 20, 16]} />
        <meshLambertMaterial color="#c9a96e" emissive="#5a4219" />
      </mesh>}

      <group position={[gx, 0, gz]}>
        {!street && <mesh position={[0, 0.5, 0]} raycast={noRaycast}><cylinderGeometry args={[4, 4, 1, 32]} /><meshLambertMaterial color="#14302a" /></mesh>}
        {!street && (
          <Html position={[0, 3, 0]} center zIndexRange={[8, 1]}>
            <span className="pointer-events-none select-none rounded-full bg-canopy px-3 py-1 text-xs font-semibold text-ivory shadow-float">Start</span>
          </Html>
        )}
      </group>

      <group ref={pin} position={pinBase} scale={street ? 0.5 : 1.7}>
        <mesh position={[0, 2.2, 0]} rotation-x={Math.PI} raycast={noRaycast} castShadow>
          <coneGeometry args={[2, 4.4, 24]} />
          <meshLambertMaterial color="#14302a" />
        </mesh>
        <mesh position={[0, 5, 0]} raycast={noRaycast} castShadow>
          <sphereGeometry args={[2.6, 24, 18]} />
          <meshLambertMaterial color="#14302a" />
        </mesh>
        <mesh position={[0, 5, 1.9]} raycast={noRaycast}>
          <sphereGeometry args={[1.1, 16, 12]} />
          <meshLambertMaterial color="#c9a96e" emissive="#6b4f1f" />
        </mesh>
      </group>
      <mesh ref={pulse} position={[end.x, ROUTE_Y + 0.05, end.z]} rotation-x={-Math.PI / 2} raycast={noRaycast}>
        <ringGeometry args={[0.75, 1, 48]} />
        <meshBasicMaterial color="#c9a96e" transparent depthWrite={false} />
      </mesh>
    </group>
  );
}

// ─── Camera ──────────────────────────────────────────────────────────────────

export const FOV = 38;
const LIMIT = { x: MAP.width / 2 + 20, z: MAP.height / 2 + 20 };
const direction = (polar, azimuth) => new THREE.Vector3(
  Math.sin(polar) * Math.sin(azimuth), Math.cos(polar), Math.sin(polar) * Math.cos(azimuth),
);

// Distance at which a ground box of `width` × `depth` fills the visible part of the view.
function fitDistance(width, depth, polar, view) {
  const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const byHeight = (depth * Math.cos(polar) + width * 0.08) / (2 * tan);
  const byWidth = width / (2 * tan * (view.width / view.height));
  return Math.max(byHeight, byWidth);
}

// Moves the camera smoothly to focus requests, keeps the view clear of the details panel
// and exposes zoom, rotate and reset to the overlay buttons.
function CameraRig({ focusRequest, panelOpen, api, needle, street }) {
  const controls = useRef(null);
  const { camera, size, gl, get } = useThree();
  const flight = useRef(null);
  const inset = useRef({ x: 0, y: 0 });
  const sizeRef = useRef(size);
  sizeRef.current = size;

  function insetTarget() {
    if (!panelOpen) return { x: 0, y: 0 };
    if (window.matchMedia('(min-width: 1024px)').matches) return { x: Math.min(400, size.width / 2), y: 0 };
    const covered = Math.max(0, gl.domElement.getBoundingClientRect().bottom - window.innerHeight * 0.45);
    return { x: 0, y: Math.min(size.height / 2, covered) };
  }

  function visibleView() {
    const target = insetTarget();
    return { width: size.width - target.x, height: size.height - target.y };
  }

  function fly(target, position, orbit = false) {
    const ctrl = controls.current;
    if (!ctrl) return;
    ctrl.autoRotate = false;
    if (reducedMotion()) {
      ctrl.target.copy(target);
      camera.position.copy(position);
      ctrl.update();
      flight.current = null;
      ctrl.autoRotate = orbit;
      return;
    }
    const distance = camera.position.distanceTo(position) + ctrl.target.distanceTo(target);
    flight.current = {
      t: 0,
      duration: THREE.MathUtils.clamp(0.7 + distance / 900, 0.8, 1.6),
      fromTarget: ctrl.target.clone(), toTarget: target,
      fromPosition: camera.position.clone(), toPosition: position, orbit,
    };
  }

  function goal(request) {
    const ctrl = controls.current;
    const azimuth = ctrl ? ctrl.getAzimuthalAngle() : 0;
    const view = visibleView();
    if (request?.landmark) {
      // The chapel, seen from the gate side so the entrance and the guide board face the camera.
      const [x, z] = toWorld(ROUNDABOUT.x, ROUNDABOUT.y);
      const target = new THREE.Vector3(x, 6.5, z);
      return [target, target.clone().addScaledVector(direction(1.05, Math.PI - 0.55), 88 / Math.min(1, (view.width / view.height) * 1.2))];
    }
    if (request?.entrance) {
      // The MONTE CIELO sign, seen from the highway as a visitor arrives; no orbit.
      const target = new THREE.Vector3(ENTRANCE_SIGN[0], 4, ENTRANCE_SIGN[1]);
      return [target, target.clone().add(new THREE.Vector3(0, 17, -78).multiplyScalar(1 / Math.min(1, (view.width / view.height) * 1.2)))];
    }
    if (!request || request.reset) {
      const polar = 0.6;
      const target = new THREE.Vector3(0, 0, 34);
      return [target, target.clone().addScaledVector(direction(polar, 0), fitDistance(MAP.width, MAP.height, polar, view) * (view.width < view.height ? 1.32 : 1.22))];
    }
    if (request.lot) {
      const { lot } = request;
      if (isApartment(lot.section)) {
        const { x, y, z, side } = nichePlacement(lot);
        const target = new THREE.Vector3(x, y, z);
        return [target, target.clone().addScaledVector(direction(1.3, side * Math.PI / 2 + side * 0.3), 90)];
      }
      const { x, z } = lotFootprint(lot);
      const target = new THREE.Vector3(x, 0, z);
      return [target, target.clone().addScaledVector(direction(0.92, azimuth), 72)];
    }
    const { left, right, top, bottom } = request.box;
    const [x, z] = toWorld((left + right) / 2, (top + bottom) / 2);
    const target = new THREE.Vector3(x, 0, z);
    if (request.section && isApartment(request.section)) {
      const frame = wallFrame(request.section);
      target.set(frame.x, frame.height * 0.35, (frame.north + frame.south) / 2);
      const polar = 1.12;
      return [target, target.clone().addScaledVector(direction(polar, -0.95), Math.max(130, frame.length * 1.25) / Math.min(1, (view.width / view.height) * 1.3))];
    }
    const polar = request.section ? 0.8 : 0.45; // blocks get a lower, more dramatic angle than routes
    const distance = Math.max(90, fitDistance(right - left, bottom - top, polar, view) * 1.4);
    // Blocks keep the visitor's rotation; routes are framed north-up, like the directions read.
    return [target, target.clone().addScaledVector(direction(polar, request.section ? azimuth : 0), distance)];
  }

  useEffect(() => {
    const [target, position] = goal(focusRequest);
    fly(target, position, Boolean(focusRequest?.landmark));
  }, [focusRequest]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const [target, position] = goal(null);
    controls.current.target.copy(target);
    camera.position.copy(position);
    if (focusRequest) {
      const [nextTarget, nextPosition] = goal(focusRequest);
      controls.current.target.copy(nextTarget);
      camera.position.copy(nextPosition);
    }
    controls.current.update();
    const stop = () => { flight.current = null; controls.current.autoRotate = false; };
    const ctrl = controls.current;
    ctrl.addEventListener('start', stop);
    return () => ctrl.removeEventListener('start', stop);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Development only: lets the pitch-video recorder (pitch-video/capture.mjs) drive the camera
  // frame by frame. Not present in production builds.
  useEffect(() => {
    if (!import.meta.env.DEV) return undefined;
    window.__capture = { camera, controls: controls.current, manual: false, get };
    return () => { delete window.__capture; };
  }, [camera, get]);

  api.current = {
    zoom(factor) {
      const ctrl = controls.current;
      const offset = camera.position.clone().sub(ctrl.target);
      const length = THREE.MathUtils.clamp(offset.length() * factor, ctrl.minDistance, ctrl.maxDistance);
      fly(ctrl.target.clone(), ctrl.target.clone().add(offset.setLength(length)));
    },
    rotate(angle) {
      const ctrl = controls.current;
      const offset = camera.position.clone().sub(ctrl.target);
      fly(ctrl.target.clone(), ctrl.target.clone().add(offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), angle)));
    },
    north() {
      const ctrl = controls.current;
      const offset = camera.position.clone().sub(ctrl.target);
      const polar = ctrl.getPolarAngle();
      fly(ctrl.target.clone(), ctrl.target.clone().addScaledVector(direction(polar, 0), offset.length()));
    },
    reset() {
      const [target, position] = goal(null);
      fly(target, position);
    },
  };

  useFrame((_, delta) => {
    const ctrl = controls.current;
    const plane = sizeRef.current;
    const wanted = insetTarget();
    const k = Math.min(1, delta * 7);
    inset.current.x += (wanted.x - inset.current.x) * k;
    inset.current.y += (wanted.y - inset.current.y) * k;
    const fullWidth = plane.width + inset.current.x;
    const fullHeight = plane.height + inset.current.y;
    camera.aspect = fullWidth / fullHeight;
    camera.setViewOffset(fullWidth, fullHeight, inset.current.x, inset.current.y, plane.width, plane.height);

    // Street view drives the camera itself (StreetCamera); the rig only keeps the panel inset.
    if (street) {
      flight.current = null;
      ctrl.autoRotate = false;
      camera.updateProjectionMatrix();
      return;
    }
    const manual = import.meta.env.DEV && window.__capture?.manual;
    if (manual) {
      flight.current = null;
      ctrl.autoRotate = false;
    }
    const current = flight.current;
    if (current) {
      current.t = Math.min(1, current.t + delta / current.duration);
      const e = easeInOut(current.t);
      ctrl.target.lerpVectors(current.fromTarget, current.toTarget, e);
      camera.position.lerpVectors(current.fromPosition, current.toPosition, e);
      // Lift the camera through the middle of long flights for a gentle arc.
      camera.position.y += Math.sin(Math.PI * e) * Math.min(120, current.fromPosition.distanceTo(current.toPosition) * 0.15);
      if (current.t >= 1) {
        flight.current = null;
        ctrl.autoRotate = current.orbit && !reducedMotion();
      }
    }
    // Keep the point of interest over the grounds.
    const clampX = manual ? 0 : THREE.MathUtils.clamp(ctrl.target.x, -LIMIT.x, LIMIT.x) - ctrl.target.x;
    const clampZ = manual ? 0 : THREE.MathUtils.clamp(ctrl.target.z, -LIMIT.z, LIMIT.z) - ctrl.target.z;
    if (clampX || clampZ) {
      ctrl.target.x += clampX; ctrl.target.z += clampZ;
      camera.position.x += clampX; camera.position.z += clampZ;
    }
    ctrl.update();
    camera.updateProjectionMatrix();
    if (needle.current) needle.current.style.transform = `rotate(${THREE.MathUtils.radToDeg(ctrl.getAzimuthalAngle())}deg)`;
  });

  return <MapControls ref={controls} makeDefault enabled={!street} enableDamping dampingFactor={0.12} minDistance={18} maxDistance={1300}
    maxPolarAngle={1.42} zoomSpeed={0.9} screenSpacePanning={false} autoRotateSpeed={0.55} />;
}

// ─── Scene ───────────────────────────────────────────────────────────────────

export default function Scene({ onLandmark, onLandmarkHover, lots, filters, selectedId, block, blockFrames, hovered, onHover, onPick, onBlockSelect, route, guideLot, focusRequest, panelOpen, api, needle, street }) {
  // Stable landmark handlers, so the memoised entrance does not re-render with every scene update.
  const landmarkProps = useRef({});
  landmarkProps.current = { onLandmark, onLandmarkHover };
  const landmarks = useMemo(() => {
    const open = (kind) => () => landmarkProps.current.onLandmark?.(kind);
    const hover = (kind) => (on) => landmarkProps.current.onLandmarkHover?.(on ? kind : null);
    return { chapel: open('chapel'), entrance: open('entrance'), chapelHover: hover('chapel'), entranceHover: hover('entrance') };
  }, []);
  const { ground, niches } = useMemo(() => ({
    ground: lots.filter((lot) => !isApartment(lot.section)),
    niches: lots.filter((lot) => isApartment(lot.section)),
  }), [lots]);
  const hoverOther = hovered && (!block || hovered.section !== block);
  const view = useMemo(() => ({
    filters, block, selectedId,
    hoverLotId: hovered && !hoverOther ? hovered.id : null,
    hoverBlock: hoverOther ? hovered.section : null,
  }), [filters, block, selectedId, hovered, hoverOther]);
  const selected = selectedId && lots.find((lot) => lot.id === selectedId);
  const nicheGeometry = useMemo(() => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), []);

  return (
    <>
      <color attach="background" args={[SKY.horizon]} />
      <fog attach="fog" args={[SKY.horizon, 2200, 5200]} />
      <SkyDome />
      {/* Daylight: a blue sky and lawn-bounced fill, and a warm, slightly low sun for long shadows. */}
      <hemisphereLight args={['#e2efff', '#7e8c66', 1.6]} />
      <directionalLight position={[-330, 330, 260]} intensity={1.85} color="#fff1db" castShadow
        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.6}
        shadow-camera-left={-460} shadow-camera-right={460} shadow-camera-top={460} shadow-camera-bottom={-460}
        shadow-camera-near={50} shadow-camera-far={1400} />

      <Ground />
      <LotInstances lots={ground} view={view} place={placeSlab} geometry={unitBox} onHover={onHover} onPick={onPick} />
      <Headstones lots={ground} />
      {Object.keys(BLOCK_BOUNDS).filter(isApartment).map((section) => <ApartmentWall key={section} section={section} />)}
      <LotInstances lots={niches} view={view} place={placeNiche} geometry={nicheGeometry} onHover={onHover} onPick={onPick} castShadow />
      <Trees />
      <Buildings />
      <Entrance onActivate={landmarks.entrance} onHover={landmarks.entranceHover} />
      <RoadKerbs />
      <BlockFurniture />
      <Chapel onActivate={landmarks.chapel} onHover={landmarks.chapelHover} />

      {blockFrames && !route && <BlockLabels frames={blockFrames} block={block} onSelect={onBlockSelect} />}
      {selected && <Beacon key={selected.id} {...lotAnchor(selected)} />}
      {route && <Route key={route.points.join()} route={route} lot={guideLot} street={Boolean(street)} />}
      {route && street && <StreetCamera route={route} walk={street.walk} onProgress={street.onProgress} />}
      <CameraRig focusRequest={focusRequest} panelOpen={panelOpen} api={api} needle={needle} street={Boolean(street && route)} />
    </>
  );
}

