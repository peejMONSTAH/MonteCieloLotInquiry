import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import LampLighting from './LampLighting';
import { getLampPoolTexture, nightState } from './nightRig';
import { lumpyGeometry, NATURAL_GROUND, surfaceTexture } from './realism';
import { KERB_HALF, KerbBlocks, kerbArc, kerbLine } from './Kerbs';

// The main entrance, after the site photos: a U-shaped drive off the highway around a lawn island
// with the MONTE CIELO letters, palms and ornamental shrubs; ENTRANCE (west lane) and EXIT ONLY
// (east lane) signs; guardhouses with hipped roofs at the gate; brick-pillar fencing with railings;
// solar street lamps; and shade trees in white square planters along the avenue.
// World units are map units (0.5 m). The gate is at (6.5, -392); the map's north edge is z = -403.

const noRaycast = () => null;
const CX = 6.5; // the drive's centre line
const CZ = -470; // the island's flat edge, along the highway
const RI = 29; // island radius
const RO = 41; // outer edge of the drive
const EDGE = -403; // the map's north edge, where the fence runs
const Y = 0.04; // road surfaces sit just above the lawn
const AVENUE = 5.5; // half the avenue's width
const GATE_Z = -392; // where the avenue starts, inside the gate
const TOP = 0.36; // the island's lawn, raised to kerb height
// The planted centre island down the avenue, from just inside the gate to short of the roundabout.
const MEDIAN = { half: 1.2, from: -386, to: -229 };
// Foxtail palms down the island: [x, z, height].
const MEDIAN_PALMS = [-372, -350, -328, -306, -284, -262, -242].map((z) => [CX, z, 11 + (Math.abs(z) % 4)]);
const LANE = 3.4; // centre of the right-hand lane, from the avenue's centre line

// Routes are traced along road centre lines; on the avenue that is the centre island, so move them
// into the right-hand lane (west, as you drive in) for the route line and the street view.
export function keepRight(points) {
  return points.map(([x, z]) => (Math.abs(x - CX) < 0.5 && z > GATE_Z - 1 && z < MEDIAN.to + 14 ? [CX - LANE, z] : [x, z]));
}

// The walk in street view starts on the highway at the entrance lane and drives in to the gate.
export const ENTRANCE_LEAD = (() => {
  const r = (RI + RO) / 2;
  const points = [[CX - r, CZ - 9]];
  for (let i = 0; i <= 10; i += 1) {
    const a = Math.PI - (i / 10) * (Math.PI / 2 - 0.35);
    points.push([CX + r * Math.cos(a), CZ + r * Math.sin(a)]);
  }
  points.push([CX - 6, -428], [CX - 6, -401]);
  return points;
})();

// Kerbs along the drive: round the island, round the outside, beside the gate road and the highway.
const driveKerbs = (() => {
  const k = KERB_HALF;
  const mouths = (x) => (x > CX - RO - 0.5 && x < CX - RI + 0.5) || (x > CX + RI - 0.5 && x < CX + RO + 0.5);
  return [
    ...kerbArc([CX, CZ], RI + k, 0, Math.PI),
    ...kerbLine([CX - RI, CZ - k], [CX + RI, CZ - k]),
    ...kerbArc([CX, CZ], RO + k, 0, Math.PI, (x) => Math.abs(x - CX) > 11.4),
    ...kerbLine([CX - 11 - k, -431], [CX - 11 - k, EDGE]),
    ...kerbLine([CX + 11 + k, -431], [CX + 11 + k, EDGE]),
    ...kerbLine([CX - 11 - k, EDGE], [CX - AVENUE - k, GATE_Z]),
    ...kerbLine([CX + 11 + k, EDGE], [CX + AVENUE + k, GATE_Z]),
    ...kerbLine([-520, -475 + k], [520, -475 + k], (x) => !mouths(x)),
    ...kerbLine([-520, -496 - k], [520, -496 - k]),
    ...[CX - RO - k, CX - RI + k, CX + RI - k, CX + RO + k].flatMap((x) => kerbLine([x, -475], [x, CZ])),
  ];
})();

const COLORS = {
  concrete: '#c8c5bc', kerb: '#b4b1a8', cream: '#efe8da', roof: '#4c3a2d', brick: '#a8653f',
  cap: '#ddd3c2', iron: '#22282a', pole: '#9aa0a2', trunk: '#9b968c', bark: '#5e4b3a',
};

// ─── Ground and roads ─────────────────────────────────────────────────────────

function Paving() {
  const concrete = useMemo(() => surfaceTexture(COLORS.concrete, 24), []);
  const lawn = useMemo(() => surfaceTexture(NATURAL_GROUND.turf, 40), []);
  const island = useMemo(() => {
    const t = surfaceTexture('#86a964', 40);
    t.repeat.set(3, 3);
    return t;
  }, []);
  useEffect(() => () => { concrete.dispose(); lawn.dispose(); island.dispose(); }, [concrete, lawn, island]);

  // Shapes are drawn in x/y with y = -z, then laid flat.
  const roads = useMemo(() => {
    const cy = -CZ;
    const ring = new THREE.Shape();
    ring.moveTo(CX - RO, cy);
    ring.absarc(CX, cy, RO, Math.PI, Math.PI * 2, false);
    ring.lineTo(CX + RI, cy);
    ring.absarc(CX, cy, RI, Math.PI * 2, Math.PI, true);
    ring.closePath();
    const rect = (x1, x2, z1, z2) => {
      const s = new THREE.Shape();
      s.moveTo(x1, -z1); s.lineTo(x2, -z1); s.lineTo(x2, -z2); s.lineTo(x1, -z2); s.closePath();
      return s;
    };
    const taper = new THREE.Shape([[CX - 11, -EDGE - 0.3], [CX + 11, -EDGE - 0.3], [CX + AVENUE, -GATE_Z], [CX + AVENUE, -GATE_Z + 6], [CX - AVENUE, -GATE_Z + 6], [CX - AVENUE, -GATE_Z]]
      .map(([x, y]) => new THREE.Vector2(x, y)));
    return new THREE.ShapeGeometry([
      ring,
      rect(CX - 11, CX + 11, -432, EDGE + 0.3), // to the gate
      taper, // narrowing through the gate into the avenue
      rect(-520, 520, -496, -475), // the highway
      rect(CX - RO, CX - RI, -475, CZ), rect(CX + RI, CX + RO, -475, CZ), // lane mouths
    ], 24);
  }, []);
  useEffect(() => () => roads.dispose(), [roads]);

  const half = { thetaStart: -Math.PI / 2, thetaLength: Math.PI };
  return (
    <group>
      {/* Lawn in front of the park, level with the grounds. */}
      <mesh position={[CX, -0.5, (EDGE + -540) / 2]} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[1100, 1, EDGE + 540]} />
        <meshLambertMaterial map={lawn} />
      </mesh>
      <mesh geometry={roads} rotation-x={-Math.PI / 2} position-y={Y} receiveShadow raycast={noRaycast}>
        <meshLambertMaterial map={concrete} />
      </mesh>
      {/* The island: a raised half-disc of lawn with a concrete kerb. */}
      <mesh position={[CX, TOP / 2, CZ]} receiveShadow raycast={noRaycast}>
        <cylinderGeometry args={[RI, RI, TOP, 64, 1, false, half.thetaStart, half.thetaLength]} />
        <meshLambertMaterial map={island} />
      </mesh>
      <KerbBlocks blocks={driveKerbs} y={Y - 0.02} />
      {/* Lawn on the other three sides, level with the grounds, for the boundary fence. */}
      <mesh position={[0, -0.62, 108]} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[1240, 1, 1022]} />
        <meshLambertMaterial map={lawn} />
      </mesh>
      {/* Lane arrows painted on the drive. */}
      <LaneArrow position={[CX - 35, CZ + 6]} rotation={Math.PI} />
      <LaneArrow position={[CX + 35, CZ + 6]} rotation={0} />
    </group>
  );
}

function LaneArrow({ position: [x, z], rotation }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 128;
    const g = canvas.getContext('2d');
    g.fillStyle = '#f4f2ec';
    g.beginPath();
    g.moveTo(32, 6); g.lineTo(58, 50); g.lineTo(42, 50); g.lineTo(42, 122); g.lineTo(22, 122); g.lineTo(22, 50); g.lineTo(6, 50);
    g.closePath();
    g.fill();
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={[x, Y + 0.03, z]} rotation={[-Math.PI / 2, 0, rotation]} raycast={noRaycast}>
      <planeGeometry args={[2.6, 5.2]} />
      <meshLambertMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
}

// ─── The sign on the island ──────────────────────────────────────────────────

function textTexture(text, { width = 1024, height = 160, color = '#f3f2ee', font = '700 132px "Source Sans 3", Arial, sans-serif' } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d');
  g.fillStyle = color;
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, width / 2, height / 2 + 6);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Deterministic pseudo-random numbers for the planting layouts.
const seeded = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// The bed around the sign, in the sign's frame (the highway is at local +z): [x, y, z, radius, height, colour].
const BED = (() => {
  const rnd = seeded(11);
  const out = [];
  // Low mixed planting in front of the plinth: yellow-green duranta, purple-red leaves and dark green.
  const tones = ['#b9b84a', '#c6c24f', '#7c3b3c', '#8f4a3c', '#4f7a3a', '#5f8c42', '#a9b04a'];
  for (let x = -21; x <= 13.5; x += 0.9) {
    for (const z of [0.9, 1.8]) {
      out.push([x + rnd() * 0.5, 0, z + rnd() * 0.4, 0.55 + rnd() * 0.35, 0.5 + rnd() * 0.3, tones[Math.floor(rnd() * tones.length)]]);
    }
  }
  // A clipped green hedge along the back of the plinth, and a low one under the peaks.
  for (let x = -12; x <= 12.5; x += 1.1) out.push([x, 0, -1.1, 0.8, 0.9, '#4e7a3a']);
  for (let x = -21; x <= -12; x += 1.1) out.push([x, 0, -0.9, 0.7, 0.7, '#5a8640']);
  // White rocks edging the bed under the logo and at the far end; the middle is a blue-grey pebble strip.
  for (let x = -22; x <= 15; x += 0.55) {
    if (x > -8.5 && x < 12) continue;
    out.push([x, 0, 3.1 + rnd() * 0.3, 0.45 + rnd() * 0.2, 0.35, rnd() > 0.3 ? '#f2f0ea' : '#dcd9d2']);
  }
  return out;
})();

const tierGeometry = new THREE.ConeGeometry(1, 1, 7, 1, true);

// A Norfolk Island pine: a straight stem carrying flat, widely spaced tiers of branches.
function NorfolkPine({ position, height = 6 }) {
  const tiers = 6;
  return (
    <group position={position}>
      <mesh position={[0, height / 2, 0]} castShadow raycast={noRaycast}>
        <cylinderGeometry args={[0.07, 0.16, height, 6]} />
        <meshLambertMaterial color="#6a5847" />
      </mesh>
      {Array.from({ length: tiers }, (_, i) => {
        const t = i / (tiers - 1);
        const r = (1 - t) * height * 0.32 + 0.35;
        return (
          <mesh key={i} geometry={tierGeometry} position={[0, height * (0.18 + 0.8 * t), 0]} rotation-y={i * 0.7} scale={[r, 0.55 + (1 - t) * 0.4, r]} castShadow raycast={noRaycast}>
            <meshLambertMaterial color={i % 2 ? '#3f6a37' : '#4a7740'} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
    </group>
  );
}

function BedPlants() {
  const mesh = useRef(null);
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    BED.forEach(([x, y, z, r, h, hex], i) => {
      dummy.position.set(x, y + h * 0.35, z);
      dummy.rotation.set(0, i * 1.7, 0);
      dummy.scale.set(r, h, r);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
      mesh.current.setColorAt(i, color.set(hex));
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.instanceColor.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={mesh} args={[shrubGeometry, null, BED.length]} castShadow receiveShadow raycast={noRaycast}>
      <meshLambertMaterial vertexColors />
    </instancedMesh>
  );
}

function NameSign() {
  const letters = useMemo(() => textTexture('MONTE  CIELO'), []);
  useEffect(() => () => letters.dispose(), [letters]);
  const width = 25;
  const height = width * (160 / 1024);
  const plinth = 0.65;
  // The group is turned to face the highway, so the viewer is at local +z. Built letters: a white face
  // over grey layers behind it for thickness, standing on a long dark-green plinth.
  return (
    <group position={[CX - 2, TOP, CZ + 11]} rotation-y={Math.PI}>
      <mesh position={[0.3, plinth / 2, -0.15]} castShadow receiveShadow raycast={noRaycast}>
        <boxGeometry args={[25.6, plinth, 0.9]} />
        <meshLambertMaterial color="#2e5848" />
      </mesh>
      {[0, -0.12, -0.24].map((depth, i) => (
        <mesh key={depth} position={[0, plinth + height / 2 - 0.15, depth]} raycast={noRaycast} castShadow={i === 0}>
          <planeGeometry args={[width, height]} />
          <meshLambertMaterial map={letters} color={i === 0 ? '#ffffff' : '#b9b9b4'} emissive={i === 0 ? '#c4c4bf' : '#2a2a28'} emissiveMap={letters} alphaTest={0.5} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <EntranceLogo position={[-16.6, 0.1, 0.2]} />
      <NorfolkPine position={[-10.4, 0, -1.4]} height={6.2} />
      <BedPlants />
      <SignLighting />
      {/* Bed soil, and the blue-grey pebble strip along the front of the letters. */}
      <mesh position={[-3.5, 0.05, 1.2]} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[37, 0.1, 4.6]} />
        <meshLambertMaterial color="#5b4a3a" />
      </mesh>
      <mesh position={[1.75, 0.12, 3.2]} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[20.5, 0.14, 0.9]} />
        <meshLambertMaterial color="#7f9096" />
      </mesh>
    </group>
  );
}

// Use the same official artwork as the header: its transparent cutout preserves
// the overlapping peaks, three greens, and bird without approximating the mark.
function EntranceLogo({ position }) {
  const source = useTexture('/brand/monte-cielo-logo.png');
  const logo = useMemo(() => {
    const texture = source.clone();
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }, [source]);
  useEffect(() => () => logo.dispose(), [logo]);
  const width = 9.2;
  const height = width * source.image.height / source.image.width;
  return (
    <group position={position}>
      {[0, -0.12, -0.24].map((depth, i) => (
        <mesh key={depth} position={[0, height / 2, depth]} castShadow={i === 0} raycast={noRaycast}>
          <planeGeometry args={[width, height]} />
          <meshLambertMaterial map={logo} color={i === 0 ? '#ffffff' : '#607969'}
            emissive="#ffffff" emissiveMap={logo} emissiveIntensity={i === 0 ? 0.18 : 0.02}
            alphaTest={0.5} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

function LaneSign({ text, position, color }) {
  const texture = useMemo(() => {
    const t = textTexture(text, { width: 512, height: 160, color, font: '800 92px "Source Sans 3", Arial, sans-serif' });
    const g = t.image.getContext('2d');
    g.globalCompositeOperation = 'destination-over';
    g.fillStyle = '#f7f6f2';
    g.fillRect(0, 0, 512, 160);
    g.globalCompositeOperation = 'source-over';
    g.strokeStyle = '#9a9a96';
    g.lineWidth = 8;
    g.strokeRect(4, 4, 504, 152);
    t.needsUpdate = true;
    return t;
  }, [text, color]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <group position={position} rotation-y={Math.PI}>
      {[-1.5, 1.5].map((x) => (
        <mesh key={x} position={[x, 1.6, 0.08]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.16, 3.2, 0.16]} />
          <meshLambertMaterial color={COLORS.iron} />
        </mesh>
      ))}
      <mesh position={[0, 2.9, 0]} castShadow raycast={noRaycast}>
        <boxGeometry args={[4.6, 1.44, 0.1]} />
        <meshLambertMaterial attach="material-0" color="#d9d7d0" />
        <meshLambertMaterial attach="material-1" color="#d9d7d0" />
        <meshLambertMaterial attach="material-2" color="#d9d7d0" />
        <meshLambertMaterial attach="material-3" color="#d9d7d0" />
        <meshLambertMaterial attach="material-4" map={texture} />
        <meshLambertMaterial attach="material-5" color="#e7e5df" />
      </mesh>
    </group>
  );
}

// ─── Plants ──────────────────────────────────────────────────────────────────

const shrubGeometry = (() => {
  // Mottled leaves: light and dark patches multiply each shrub's colour.
  const geometry = lumpyGeometry(2, 0.08, 0.55);
  const p = geometry.attributes.position;
  const colors = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 1) {
    const n = Math.sin(p.getX(i) * 9.1 + p.getY(i) * 5.3) * Math.cos(p.getZ(i) * 7.7 - p.getX(i) * 3.1);
    const k = 0.85 + 0.25 * n + 0.12 * (p.getY(i) + 1) / 2;
    colors.set([k, k * (1 + 0.08 * n), k], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
})();

// Rounded shrubs: [x, z, radius, colour].
const SHRUBS = [
  // On the island, after the photos: red crotons by the palms, clipped green domes at the edge.
  [CX - 24, CZ + 4, 2.6, '#b4452f'], [CX - 14, CZ + 15, 1.9, '#b85735'], [CX + 25, CZ + 12, 2.7, '#b4452f'], [CX + 28, CZ + 5, 2.1, '#c0623a'],
  [CX + 9, CZ + 17, 1.8, '#9a3b2c'], [CX - 9, CZ + 18, 1.7, '#b04a30'],
  [CX - 19, CZ + 3, 1.6, '#5f8a42'], [CX - 27, CZ + 2, 1.5, '#5a8a40'], [CX + 23, CZ + 6, 2.3, '#5f8a42'], [CX - 20, CZ + 16, 1.8, '#6a944a'], [CX + 20, CZ + 17, 1.9, '#6a944a'],
  [CX, CZ + 25, 1.6, '#5d8741'], [CX - 6, CZ + 4, 1.2, '#6f9a4b'], [CX + 8, CZ + 4, 1.2, '#6f9a4b'],
  // Along the frontage and the drive.
  [CX - 50, CZ + 18, 2, '#5f8a42'], [CX - 47, CZ + 34, 2.2, '#6a944a'], [CX + 50, CZ + 18, 2, '#5f8a42'], [CX + 48, CZ + 34, 2.3, '#6a944a'],
  [CX - 20, -412, 1.6, '#5f8a42'], [CX + 33, -412, 1.6, '#5f8a42'], [CX - 30, -414, 1.8, '#6a944a'], [CX + 43, -414, 1.8, '#6a944a'],
];

function Shrubs() {
  const mesh = useRef(null);
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    SHRUBS.forEach(([x, z, r, hex], i) => {
      const onIsland = Math.hypot(x - CX, z - CZ) < RI && z > CZ;
      dummy.position.set(x, (onIsland ? TOP : 0) + r * 0.5, z);
      dummy.rotation.set(0, i * 1.3, 0);
      // Crotons (the reds) grow tall and rounded-conical; the rest are clipped domes.
      const tall = new THREE.Color(hex).r > 0.55;
      dummy.position.y = (onIsland ? TOP : 0) + r * (tall ? 1.1 : 0.5);
      dummy.scale.set(r, r * (tall ? 1.55 : 0.8), r);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
      mesh.current.setColorAt(i, color.set(hex));
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.instanceColor.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={mesh} args={[shrubGeometry, null, SHRUBS.length]} castShadow receiveShadow raycast={noRaycast}>
      <meshLambertMaterial vertexColors />
    </instancedMesh>
  );
}

// Palm fronds: a drooping, tapering strip with a feathered leaf texture.
function frondTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  g.strokeStyle = '#ffffff';
  g.lineCap = 'round';
  for (let y = 6; y < 250; y += 4.5) {
    const reach = 30 * Math.sin((y / 256) * Math.PI) + 2;
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(32, y); g.lineTo(32 - reach, y + 14); g.stroke();
    g.beginPath(); g.moveTo(32, y); g.lineTo(32 + reach, y + 14); g.stroke();
  }
  g.lineWidth = 4;
  g.beginPath(); g.moveTo(32, 0); g.lineTo(32, 256); g.stroke();
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const FROND_LENGTH = 7;
const frondGeometry = (() => {
  const geometry = new THREE.PlaneGeometry(1, 1, 2, 10);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const across = p.getX(i); // -0.5 .. 0.5
    const t = p.getY(i) + 0.5; // 0 at the trunk, 1 at the tip
    const width = 3.3 * (0.3 + Math.sin(Math.PI * Math.min(1, t * 1.15)) * 0.75);
    const droop = t * 2.2 - t * t * 4.6;
    p.setXYZ(i, across * width, droop - Math.abs(across) * 0.5, t * FROND_LENGTH);
  }
  geometry.computeVertexNormals();
  return geometry;
})();
const trunkGeometry = new THREE.CylinderGeometry(0.26, 0.4, 1, 8, 1).translate(0, 0.5, 0);

// Palms: [x, z, height]. The cluster behind the letters, then along the frontage.
const PALMS = [
  [CX - 9, CZ + 16, 15], [CX - 4, CZ + 20, 18], [CX + 1, CZ + 15, 16], [CX + 5, CZ + 21, 19], [CX + 10, CZ + 16, 14], [CX - 13, CZ + 21, 13], [CX + 14, CZ + 22, 15],
  [CX - 70, -470, 16], [CX - 95, -468, 14], [CX + 72, -471, 17], [CX + 96, -469, 14], [CX - 58, -430, 13], [CX + 60, -428, 15],
  ...MEDIAN_PALMS,
];
const FRONDS = 17;

function Palms() {
  const trunks = useRef(null);
  const fronds = useRef(null);
  const texture = useMemo(frondTexture, []);
  useEffect(() => () => texture.dispose(), [texture]);
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    PALMS.forEach(([x, z, h], i) => {
      const onIsland = (Math.hypot(x - CX, z - CZ) < RI && z > CZ) || (x === CX && z > MEDIAN.from && z < MEDIAN.to);
      const base = onIsland ? TOP : 0;
      const lean = 0.04 + (i % 4) * 0.025;
      const dir = i * 2.1;
      dummy.position.set(x, base, z);
      dummy.rotation.set(Math.cos(dir) * lean, 0, Math.sin(dir) * lean);
      dummy.scale.set(1, h, 1);
      dummy.updateMatrix();
      trunks.current.setMatrixAt(i, dummy.matrix);
      const top = new THREE.Vector3(0, h, 0).applyEuler(new THREE.Euler(Math.cos(dir) * lean, 0, Math.sin(dir) * lean)).add(new THREE.Vector3(x, base, z));
      for (let k = 0; k < FRONDS; k += 1) {
        dummy.position.copy(top);
        const lift = k % 3 === 0 ? -0.95 : k % 3 === 1 ? -0.5 : -0.05;
        dummy.rotation.set(0, (k / FRONDS) * Math.PI * 2 + i, 0);
        dummy.rotateX(lift);
        dummy.scale.setScalar(0.85 + ((i + k) % 5) * 0.06);
        dummy.updateMatrix();
        fronds.current.setMatrixAt(i * FRONDS + k, dummy.matrix);
        fronds.current.setColorAt(i * FRONDS + k, color.set(k % 2 ? '#4f7d31' : '#62903b').multiplyScalar(lift < -0.5 ? 1.1 : 1));
      }
    });
    trunks.current.instanceMatrix.needsUpdate = true;
    fronds.current.instanceMatrix.needsUpdate = true;
    fronds.current.instanceColor.needsUpdate = true;
  }, []);
  return (
    <group>
      <instancedMesh ref={trunks} args={[trunkGeometry, null, PALMS.length]} castShadow raycast={noRaycast}>
        <meshLambertMaterial color={COLORS.trunk} />
      </instancedMesh>
      <instancedMesh ref={fronds} args={[frondGeometry, null, PALMS.length * FRONDS]} castShadow raycast={noRaycast}>
        <meshLambertMaterial map={texture} alphaTest={0.45} side={THREE.DoubleSide} />
      </instancedMesh>
    </group>
  );
}

const canopyGeometry = lumpyGeometry(2, 0.09, 0.7);

// Broadleaf shade trees: [x, z, radius, planter]. Planters are the white squares along the avenue.
const TREES = [
  ...[-357, -332, -287, -262].flatMap((z) => [[CX - 19, z, 6, true], [CX + 19, z, 6, true]]),
  [CX + 75, -425, 10], [CX + 95, -440, 12], [CX + 120, -425, 11], [CX + 140, -450, 13], [CX + 70, -505, 9],
  [CX - 80, -425, 9], [CX - 105, -445, 11], [CX - 130, -425, 10], [CX - 150, -450, 12], [CX - 75, -508, 9],
];
const LOBES = [[0, 0.1, 0, 1], [0.5, -0.12, 0.2, 0.72], [-0.44, -0.08, -0.25, 0.7], [0.05, 0.42, -0.1, 0.62]];

function ShadeTrees() {
  const trunks = useRef(null);
  const canopies = useRef(null);
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const greens = ['#56784a', '#64854f', '#4b6b42', '#6f8d58'];
    TREES.forEach(([x, z, r], i) => {
      const trunk = r * 0.85;
      dummy.position.set(x, 0, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(r / 6, trunk, r / 6);
      dummy.updateMatrix();
      trunks.current.setMatrixAt(i, dummy.matrix);
      LOBES.forEach(([ox, oy, oz, k], lobe) => {
        const turn = i * 1.9;
        dummy.position.set(x + (ox * Math.cos(turn) - oz * Math.sin(turn)) * r, trunk + r * (0.7 + oy), z + (ox * Math.sin(turn) + oz * Math.cos(turn)) * r);
        dummy.rotation.set(0, turn + lobe, 0);
        dummy.scale.setScalar(r * k);
        dummy.updateMatrix();
        canopies.current.setMatrixAt(i * LOBES.length + lobe, dummy.matrix);
        canopies.current.setColorAt(i * LOBES.length + lobe, color.set(greens[(i + lobe) % greens.length]));
      });
    });
    trunks.current.instanceMatrix.needsUpdate = true;
    canopies.current.instanceMatrix.needsUpdate = true;
    canopies.current.instanceColor.needsUpdate = true;
  }, []);
  const planters = TREES.filter((tree) => tree[3]);
  return (
    <group>
      <instancedMesh ref={trunks} args={[new THREE.CylinderGeometry(0.22, 0.42, 1, 7).translate(0, 0.5, 0), null, TREES.length]} castShadow raycast={noRaycast}>
        <meshLambertMaterial color={COLORS.bark} />
      </instancedMesh>
      <instancedMesh ref={canopies} args={[canopyGeometry, null, TREES.length * LOBES.length]} castShadow receiveShadow raycast={noRaycast}>
        <meshLambertMaterial />
      </instancedMesh>
      {planters.map(([x, z]) => (
        <group key={`${x},${z}`} position={[x, 0, z]}>
          {[[0, -3.4, 7.2, 0.5], [0, 3.4, 7.2, 0.5], [-3.4, 0, 0.5, 6.4], [3.4, 0, 0.5, 6.4]].map(([px, pz, w, d]) => (
            <mesh key={`${px},${pz}`} position={[px, 0.25, pz]} castShadow raycast={noRaycast}>
              <boxGeometry args={[w, 0.5, d]} />
              <meshLambertMaterial color="#f1efe9" />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

// ─── Gatehouses, fence and lamps ─────────────────────────────────────────────

// Canvas textures for the guardhouses, made once on first use.
const houseTextures = (() => {
  let cache = null;
  const make = (draw, w = 256, h = 256) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  return () => {
    if (cache) return cache;
    // Random grey fieldstone cladding for the plinths.
    const stone = make((g, w, h) => {
      g.fillStyle = '#4c4a45';
      g.fillRect(0, 0, w, h);
      let seed = 7;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      for (let y = 0; y < h; y += 22) {
        for (let x = -rnd() * 30; x < w; x += 26 + rnd() * 22) {
          const v = 100 + rnd() * 70;
          g.fillStyle = `rgb(${v},${v - 4},${v - 10})`;
          g.beginPath();
          g.roundRect(x + 2, y + 2, 22 + rnd() * 18, 18 + rnd() * 3, 5);
          g.fill();
        }
      }
    });
    // Vertical timber boards for the gable ends.
    const boards = make((g, w, h) => {
      for (let x = 0; x < w; x += 16) {
        const v = 120 + ((x * 37) % 40);
        g.fillStyle = `rgb(${v},${v * 0.66},${v * 0.42})`;
        g.fillRect(x, 0, 16, h);
        g.fillStyle = 'rgba(40,24,14,0.55)';
        g.fillRect(x, 0, 2, h);
      }
    });
    // Grey-brown roof shingles in courses.
    const shingles = make((g, w, h) => {
      g.fillStyle = '#6d645b';
      g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) {
        g.fillStyle = 'rgba(30,26,22,0.45)';
        g.fillRect(0, y, w, 2);
        for (let x = (y / 16) % 2 ? 0 : 12; x < w; x += 24) {
          g.fillStyle = `rgba(${(x * y) % 2 ? 255 : 0},${(x * y) % 2 ? 255 : 0},${(x * y) % 2 ? 255 : 0},0.05)`;
          g.fillRect(x, y + 2, 24, 14);
          g.fillStyle = 'rgba(30,26,22,0.35)';
          g.fillRect(x, y, 1.5, 16);
        }
      }
    });
    // Black wrought-iron gate leaf: frame, pickets with spear tips and a lower rail.
    const gate = make((g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = '#1d2224';
      g.fillRect(0, 0, w, 12);
      g.fillRect(0, h - 14, w, 14);
      g.fillRect(0, h * 0.62, w, 8);
      g.fillRect(0, 0, 12, h);
      g.fillRect(w - 12, 0, 12, h);
      for (let x = 22; x < w - 12; x += 20) g.fillRect(x, 0, 5, h);
    }, 256, 192);
    cache = { stone, boards, shingles, gate };
    return cache;
  };
})();

const HOUSE = { terracotta: '#c7865c', trim: '#f3f0e8', wood: '#4d3426', glass: '#1f2a2e', roof: '#6d645b' };
const WINDOW_DAY = new THREE.Color(HOUSE.glass);
const WINDOW_NIGHT = new THREE.Color('#967b58');

// A Monte Cielo guardhouse, after the real gate: fieldstone plinth, terracotta corner pillars, white bands,
// dark timber walls with glazing, deep white eaves and a grey shingle roof. The main house adds a timber gable.
function Booth({ position, size: [w, d], height = 4.4, roofHeight = 2.6, gable = false, rotation = 0 }) {
  const tex = houseTextures();
  const interiorLight = useRef(null);
  const porchLight = useRef(null);
  const top = 0.4 + height; // the walls' top
  const eaveW = w + 2.4;
  const eaveD = d + 2.4;
  const mats = useMemo(() => {
    const stone = tex.stone.clone();
    stone.repeat.set(w / 2.4, 0.5);
    stone.needsUpdate = true;
    const shingles = tex.shingles.clone();
    shingles.repeat.set(2, 2);
    shingles.needsUpdate = true;
    const boards = tex.boards.clone();
    boards.repeat.set(w / 2.5, 1);
    boards.needsUpdate = true;
    return {
      stone: new THREE.MeshLambertMaterial({ map: stone }),
      roof: new THREE.MeshLambertMaterial({ map: shingles, flatShading: true }),
      boards: new THREE.MeshLambertMaterial({ map: boards, side: THREE.DoubleSide }),
      windows: new THREE.MeshLambertMaterial({ color: HOUSE.glass, emissive: '#ffddb0', emissiveIntensity: 0 }),
      lamps: new THREE.MeshLambertMaterial({ color: '#eee6d5', emissive: '#ffe5bd', emissiveIntensity: 0 }),
    };
  }, [tex, w]);
  useEffect(() => () => Object.values(mats).forEach((material) => {
    material.map?.dispose();
    material.dispose();
  }), [mats]);
  useFrame(() => {
    const glow = nightState.lampGlow;
    mats.windows.color.copy(WINDOW_DAY).lerp(WINDOW_NIGHT, glow);
    mats.windows.emissiveIntensity = glow * 0.85;
    mats.lamps.emissiveIntensity = glow * 1.8;
    if (interiorLight.current) interiorLight.current.intensity = glow * 16;
    if (porchLight.current) porchLight.current.intensity = glow * 7;
  });
  const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  const faces = [[0, d / 2, 0, w], [0, -d / 2, Math.PI, w], [w / 2, 0, Math.PI / 2, d], [-w / 2, 0, -Math.PI / 2, d]];
  const wallTop = top - 0.55;
  const glassH = (wallTop - 1.75) * 0.62;
  // A low hipped skirt from the eaves, then either a gable or a pyramid on top.
  const skirtH = gable ? roofHeight * 0.38 : roofHeight;
  const skirtTop = gable ? 0.72 : 0.08; // fraction of the eave width the skirt narrows to
  const ridgeW = eaveW * skirtTop;
  const ridgeD = eaveD * skirtTop + 0.6;
  const rise = roofHeight - skirtH + 0.4;
  const slope = Math.hypot(ridgeW / 2 + 0.3, rise);
  const pitch = Math.atan2(rise, ridgeW / 2 + 0.3);
  const gableShape = useMemo(() => new THREE.ShapeGeometry(new THREE.Shape([
    new THREE.Vector2(-ridgeW / 2, 0), new THREE.Vector2(ridgeW / 2, 0), new THREE.Vector2(0, rise - 0.15),
  ])), [ridgeW, rise]);
  const roofBase = top + 0.3;
  return (
    <group position={position} rotation-y={rotation}>
      <pointLight ref={interiorLight} name="guardhouse-interior" position={[0, top - 0.65, 0]}
        color="#ffdfb1" intensity={0} distance={w * 2.6} decay={2} />
      <pointLight ref={porchLight} name="guardhouse-porch" position={[0, top - 0.28, -d / 2 - 0.65]}
        color="#ffe4bd" intensity={0} distance={w * 1.6} decay={2} />
      {/* Recessed ceiling panel and small warm strips beneath the front and rear eaves. */}
      <mesh position={[0, top - 0.04, 0]} material={mats.lamps} raycast={noRaycast}>
        <boxGeometry args={[w * 0.38, 0.07, d * 0.38]} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[0, top - 0.04, side * (d / 2 + 0.32)]}
          material={mats.lamps} raycast={noRaycast}>
          <boxGeometry args={[w * 0.72, 0.065, 0.16]} />
        </mesh>
      ))}
      {/* Pad and fieldstone plinth. */}
      <mesh position={[0, 0.2, 0]} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[w + 1, 0.4, d + 1]} />
        <meshLambertMaterial color={COLORS.kerb} />
      </mesh>
      <mesh position={[0, 0.95, 0]} castShadow material={mats.stone} raycast={noRaycast}>
        <boxGeometry args={[w + 0.14, 1.1, d + 0.14]} />
      </mesh>
      <mesh position={[0, 1.6, 0]} raycast={noRaycast}>
        <boxGeometry args={[w + 0.34, 0.2, d + 0.34]} />
        <meshLambertMaterial color={HOUSE.trim} />
      </mesh>
      {/* Dark timber walls. */}
      <mesh position={[0, (1.7 + top) / 2, 0]} castShadow raycast={noRaycast}>
        <boxGeometry args={[w - 0.1, top - 1.7, d - 0.1]} />
        <meshLambertMaterial color={HOUSE.wood} />
      </mesh>
      {/* Glazing with white frames on every side; a door on the side facing the lane. */}
      {faces.map(([x, z, ry, span], i) => (
        <group key={i} position={[x, 0, z]} rotation-y={ry}>
          <mesh position={[0, 1.75 + glassH / 2 + 0.25, 0.01]} raycast={noRaycast}>
            <boxGeometry args={[span * 0.62 + 0.2, glassH + 0.2, 0.06]} />
            <meshLambertMaterial color={HOUSE.trim} />
          </mesh>
          <mesh name="guardhouse-window" position={[0, 1.75 + glassH / 2 + 0.25, 0.05]}
            material={mats.windows} raycast={noRaycast}>
            <boxGeometry args={[span * 0.62, glassH, 0.03]} />
          </mesh>
          <mesh position={[0, 1.75 + glassH / 2 + 0.25, 0.08]} raycast={noRaycast}>
            <boxGeometry args={[0.08, glassH, 0.03]} />
            <meshLambertMaterial color={HOUSE.trim} />
          </mesh>
          {i === 0 && (
            <mesh position={[span * 0.3, (1.7 + wallTop) / 2, 0.04]} raycast={noRaycast}>
              <boxGeometry args={[0.9, wallTop - 1.7, 0.05]} />
              <meshLambertMaterial color="#5f4030" />
            </mesh>
          )}
        </group>
      ))}
      {/* Terracotta corner pillars. */}
      {corners.map(([sx, sz]) => (
        <mesh key={`${sx}${sz}`} position={[sx * (w / 2 - 0.05), (1.7 + top) / 2, sz * (d / 2 - 0.05)]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.7, top - 1.7, 0.7]} />
          <meshLambertMaterial color={HOUSE.terracotta} />
        </mesh>
      ))}
      {/* White lintel band and the deep eaves' fascia. */}
      <mesh position={[0, wallTop + 0.27, 0]} raycast={noRaycast}>
        <boxGeometry args={[w + 0.5, 0.55, d + 0.5]} />
        <meshLambertMaterial color={HOUSE.trim} />
      </mesh>
      <mesh position={[0, top + 0.15, 0]} castShadow raycast={noRaycast}>
        <boxGeometry args={[eaveW, 0.32, eaveD]} />
        <meshLambertMaterial color={HOUSE.trim} />
      </mesh>
      {/* Hipped roof: a skirt, or the whole pyramid on the kiosks. */}
      <mesh position={[0, roofBase + skirtH / 2, 0]} rotation-y={Math.PI / 4} scale={[1, 1, eaveD / eaveW]} castShadow material={mats.roof} raycast={noRaycast}>
        <cylinderGeometry args={[(eaveW * skirtTop) / Math.SQRT2, eaveW / Math.SQRT2, skirtH, 4, 1]} />
      </mesh>
      {!gable && (
        <mesh position={[0, roofBase + skirtH + 0.18, 0]} raycast={noRaycast}>
          <sphereGeometry args={[0.22, 8, 6]} />
          <meshLambertMaterial color={HOUSE.trim} />
        </mesh>
      )}
      {gable && (
        <group position={[0, roofBase + skirtH - 0.05, 0]}>
          {/* Two roof planes along the lane, meeting at the ridge. */}
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * (ridgeW / 4 + 0.15), rise / 2, 0]} rotation-z={-side * pitch} castShadow material={mats.roof} raycast={noRaycast}>
              <boxGeometry args={[slope + 0.1, 0.22, ridgeD]} />
            </mesh>
          ))}
          <mesh position={[0, rise + 0.05, 0]} raycast={noRaycast}>
            <boxGeometry args={[0.32, 0.2, ridgeD + 0.1]} />
            <meshLambertMaterial color="#5a524a" />
          </mesh>
          {/* Timber-board gable ends with white bargeboards. */}
          {[-1, 1].map((end) => (
            <group key={end} position={[0, 0, end * (ridgeD / 2 - 0.35)]}>
              <mesh geometry={gableShape} material={mats.boards} raycast={noRaycast} />
              {[-1, 1].map((side) => (
                <mesh key={side} position={[side * (ridgeW / 4 + 0.1), rise / 2, end * 0.4]} rotation-z={-side * pitch} raycast={noRaycast}>
                  <boxGeometry args={[slope + 0.2, 0.3, 0.14]} />
                  <meshLambertMaterial color={HOUSE.trim} />
                </mesh>
              ))}
              <mesh position={[0, 0.06, end * 0.1]} raycast={noRaycast}>
                <boxGeometry args={[ridgeW, 0.2, 0.2]} />
                <meshLambertMaterial color={HOUSE.trim} />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </group>
  );
}

// An open wrought-iron gate leaf, swung back along the lane from its hinge.
function GateLeaf({ position, rotation, width = 4.2, height = 2.9 }) {
  const { gate } = houseTextures();
  return (
    <group position={position} rotation-y={rotation}>
      <mesh position={[width / 2, 0.15 + height / 2, 0]} raycast={noRaycast}>
        <planeGeometry args={[width, height]} />
        <meshLambertMaterial map={gate} transparent alphaTest={0.5} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.15 + height / 2, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.16, height + 0.25, 0.16]} />
        <meshLambertMaterial color={COLORS.iron} />
      </mesh>
    </group>
  );
}

function Gatehouses() {
  return (
    <group>
      {/* The gabled guardhouse between the lanes, and a hipped kiosk on each side, as at the real gate. */}
      <Booth position={[CX, 0, -412]} size={[4.6, 4.6]} height={4.6} roofHeight={3.4} gable />
      <Booth position={[CX - 16, 0, -408]} size={[3.4, 3.4]} height={4.1} roofHeight={2.3} />
      <Booth position={[CX + 16, 0, -408]} size={[3.4, 3.4]} height={4.1} roofHeight={2.3} />
      {/* Iron gates standing open beside each kiosk. */}
      {[-1, 1].map((side) => (
        <GateLeaf key={side} position={[CX + side * 14.2, 0, -406.3]} rotation={-Math.PI / 2} />
      ))}
      {/* Raised barrier arms. */}
      {[-1, 1].map((side) => (
        <group key={side} position={[CX + side * 2.6, 1.1, -409]} rotation-z={side * 1.2}>
          <mesh position={[side * 2.6, 0, 0]} castShadow raycast={noRaycast}>
            <boxGeometry args={[5.2, 0.18, 0.18]} />
            <meshLambertMaterial color="#e9e4dc" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// Brick pillars with stone caps, a low wall and black railings, all round the grounds (open at the gate).
const SIDE = 301.5; // just inside the map's east and west edges
const SOUTH = 408; // beyond the south road
const FENCE = [
  [[-SIDE, EDGE - 0.8], [CX - 22, EDGE - 0.8]], [[CX + 22, EDGE - 0.8], [SIDE, EDGE - 0.8]],
  [[SIDE, EDGE - 0.8], [SIDE, SOUTH]], [[SIDE, SOUTH], [-SIDE, SOUTH]], [[-SIDE, SOUTH], [-SIDE, EDGE - 0.8]],
];

function Fence() {
  const pillars = useRef(null);
  const caps = useRef(null);
  const pickets = useRef(null);
  const layout = useMemo(() => {
    const posts = [];
    const bars = [];
    const seen = new Set();
    FENCE.forEach(([[x1, z1], [x2, z2]]) => {
      const length = Math.hypot(x2 - x1, z2 - z1);
      const rotation = Math.atan2(x2 - x1, z2 - z1);
      const count = Math.round(length / 14);
      for (let i = 0; i <= count; i += 1) {
        const x = x1 + ((x2 - x1) * i) / count;
        const z = z1 + ((z2 - z1) * i) / count;
        const key = `${x.toFixed(3)},${z.toFixed(3)}`;
        if (!seen.has(key)) { posts.push([x, z]); seen.add(key); }
      }
      for (let d = 0; d <= length; d += 0.9) bars.push([x1 + ((x2 - x1) * d) / length, z1 + ((z2 - z1) * d) / length, rotation]);
    });
    return { posts, bars };
  }, []);
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    layout.posts.forEach(([x, z], i) => {
      dummy.position.set(x, 2.3, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1.8, 4.6, 1.8);
      dummy.updateMatrix();
      pillars.current.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, 4.75, z);
      dummy.scale.set(2.2, 0.3, 2.2);
      dummy.updateMatrix();
      caps.current.setMatrixAt(i, dummy.matrix);
    });
    layout.bars.forEach(([x, z, rotation], i) => {
      dummy.position.set(x, 2.2, z);
      dummy.rotation.set(0, rotation, 0);
      dummy.scale.set(0.09, 2.8, 0.09);
      dummy.updateMatrix();
      pickets.current.setMatrixAt(i, dummy.matrix);
    });
    [pillars, caps, pickets].forEach((m) => { m.current.instanceMatrix.needsUpdate = true; m.current.computeBoundingSphere(); });
  }, [layout]);
  const box = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  return (
    <group>
      <instancedMesh name="fence-pillars" ref={pillars} args={[box, null, layout.posts.length]} castShadow raycast={noRaycast}>
        <meshLambertMaterial color={COLORS.brick} />
      </instancedMesh>
      <instancedMesh ref={caps} args={[box, null, layout.posts.length]} castShadow raycast={noRaycast}>
        <meshLambertMaterial color={COLORS.cap} />
      </instancedMesh>
      <instancedMesh ref={pickets} args={[box, null, layout.bars.length]} raycast={noRaycast}>
        <meshLambertMaterial color={COLORS.iron} />
      </instancedMesh>
      <PillarLighting posts={layout.posts} />
      {FENCE.map(([[x1, z1], [x2, z2]]) => {
        const length = Math.hypot(x2 - x1, z2 - z1);
        const rotation = Math.atan2(x2 - x1, z2 - z1);
        const centre = [(x1 + x2) / 2, (z1 + z2) / 2];
        return (
          <group key={`${x1},${z1}`} position={[centre[0], 0, centre[1]]} rotation-y={rotation}>
            {/* Low cream wall, reaching a little below ground so it sits on any lawn level. */}
            <mesh position={[0, 0.35, 0]} castShadow receiveShadow raycast={noRaycast}>
              <boxGeometry args={[0.7, 1.1, length]} />
              <meshLambertMaterial color={COLORS.cream} />
            </mesh>
            {[1.5, 3.5].map((y) => (
              <mesh key={y} position={[0, y, 0]} raycast={noRaycast}>
                <boxGeometry args={[0.12, 0.12, length]} />
                <meshLambertMaterial color={COLORS.iron} />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
}

// Concealed bands below the existing stone caps add no height or extra posts.
// Instanced face washes light every pillar without adding hundreds of lights.
function PillarLighting({ posts }) {
  const bands = useRef(null);
  const trims = useRef(null);
  const washes = useRef(null);
  const anchors = useMemo(() => posts.map(([x, z]) => [x, 4.5, z]), [posts]);
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    posts.forEach(([x, z], i) => {
      dummy.position.set(x, 4.51, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(2.02, 0.13, 2.02);
      dummy.updateMatrix();
      bands.current.setMatrixAt(i, dummy.matrix);
      dummy.position.y = 4.42;
      dummy.scale.set(2.06, 0.05, 2.06);
      dummy.updateMatrix();
      trims.current.setMatrixAt(i, dummy.matrix);
      for (let face = 0; face < 4; face += 1) {
        const angle = face * Math.PI / 2;
        dummy.position.set(x + Math.sin(angle) * 0.918, 3, z + Math.cos(angle) * 0.918);
        dummy.rotation.set(0, angle, 0);
        dummy.scale.set(1.8, 3.2, 1);
        dummy.updateMatrix();
        washes.current.setMatrixAt(i * 4 + face, dummy.matrix);
      }
    });
    [bands, trims, washes].forEach(({ current: mesh }) => {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    });
  }, [posts]);
  useFrame(() => {
    const glow = nightState.lampGlow;
    bands.current.material.emissiveIntensity = glow * 1.6;
    washes.current.visible = glow > 0.001;
    washes.current.material.opacity = glow * 0.22;
  });
  return (
    <group name="fence-pillar-lighting">
      <instancedMesh name="fence-pillar-bands" ref={bands} args={[null, null, posts.length]} raycast={noRaycast}>
        <boxGeometry args={[1, 1, 1]} />
        <meshLambertMaterial color="#ded4bc" emissive="#ffe1a3" emissiveIntensity={0} />
      </instancedMesh>
      <instancedMesh ref={trims} args={[null, null, posts.length]} raycast={noRaycast}>
        <boxGeometry args={[1, 1, 1]} />
        <meshLambertMaterial color="#364038" />
      </instancedMesh>
      <instancedMesh name="fence-pillar-washes" ref={washes} args={[null, null, posts.length * 4]} raycast={noRaycast}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={getLampPoolTexture()} transparent opacity={0} depthWrite={false}
          blending={THREE.AdditiveBlending} polygonOffset polygonOffsetFactor={-1} />
      </instancedMesh>
      <LampLighting anchors={anchors} lightCount={0} radius={9} groundY={0.06}
        poolOpacity={0.2} haloOpacity={0.12} haloSize={1.2} />
    </group>
  );
}

// Solar street lamps: [x, z, facing].
const LAMPS = [
  [CX - 44, -455, 0], [CX - 42, -425, 0], [CX + 44, -455, Math.PI], [CX + 42, -425, Math.PI],
  [CX - 13.5, -396, 0], [CX + 13.5, -396, Math.PI], [CX - 13, -340, 0], [CX + 13, -300, Math.PI], [CX - 13, -250, 0],
  [CX - 21, -404, 0], [CX + 21, -404, Math.PI],
];
const GATE_LIGHT_ANCHORS = LAMPS.map(([x, z, facing]) => [x + Math.cos(facing) * 1.7, 11.5, z]);

function Lamps() {
  const bulbs = useRef([]);
  useFrame(() => {
    bulbs.current.forEach((material) => { if (material) material.emissiveIntensity = nightState.lampGlow * 3; });
  });
  return (
    <group>
      <LampLighting anchors={GATE_LIGHT_ANCHORS} lightCount={3} power={350} radius={35} groundY={Y + 0.04} />
      {LAMPS.map(([x, z, facing], i) => (
        <group key={`${x},${z}`} position={[x, 0, z]} rotation-y={facing}>
          <mesh position={[0, 6, 0]} castShadow raycast={noRaycast}>
            <cylinderGeometry args={[0.1, 0.16, 12, 8]} />
            <meshLambertMaterial color={COLORS.pole} />
          </mesh>
          <mesh position={[0.9, 11.8, 0]} raycast={noRaycast}>
            <boxGeometry args={[1.8, 0.12, 0.12]} />
            <meshLambertMaterial color={COLORS.pole} />
          </mesh>
          <mesh position={[1.7, 11.65, 0]} raycast={noRaycast}>
            <boxGeometry args={[0.9, 0.18, 0.4]} />
            <meshLambertMaterial color="#5d6366" />
          </mesh>
          <mesh position={[1.7, 11.54, 0]} raycast={noRaycast}>
            <boxGeometry args={[0.76, 0.04, 0.33]} />
            <meshLambertMaterial ref={(material) => { bulbs.current[i] = material; }} color="#e6e2d5" emissive="#ffe1a0" emissiveIntensity={0} />
          </mesh>
          <mesh position={[0, 12.4, 0]} rotation-z={0.35} castShadow raycast={noRaycast}>
            <boxGeometry args={[1.6, 0.08, 1]} />
            <meshLambertMaterial color="#26323a" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// In the sign's local frame, +Z faces the highway. Dedicated targets keep the
// beams on the lettering and mountain logo even when the entrance is moved.
function SignLighting() {
  const fixtures = useMemo(() => [
    ...[-9, 0, 9].map((x) => ({ x, z: 4.8, targetX: x, targetY: 3, power: 34, angle: 0.56, logo: false })),
    { x: -19.4, z: 4.5, targetX: -18.7, targetY: 3, power: 40, angle: 0.44, logo: true },
    { x: -13.8, z: 4.5, targetX: -14.5, targetY: 3, power: 40, angle: 0.44, logo: true },
  ].map((fixture) => {
    const position = new THREE.Vector3(fixture.x, 0.48, fixture.z);
    const target = new THREE.Object3D();
    target.position.set(fixture.targetX, fixture.targetY, 0.2);
    const direction = target.position.clone().sub(position).normalize();
    return { ...fixture, position, target, rotation: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction) };
  }), []);
  const lights = useRef([]);
  const lenses = useRef([]);
  useFrame(() => {
    fixtures.forEach(({ power }, i) => {
      if (lights.current[i]) lights.current[i].intensity = nightState.spotGlow * power;
      if (lenses.current[i]) lenses.current[i].emissiveIntensity = nightState.spotGlow * 0.85;
    });
  });
  return fixtures.map(({ position, target, rotation, angle, logo }, i) => (
    <group key={i}>
      <primitive object={target} />
      <spotLight ref={(light) => { lights.current[i] = light; }} name={logo ? 'gate-logo-wash' : 'gate-letter-wash'}
        position={position} target={target} color={logo ? '#fff1dc' : '#ffe7c4'} intensity={0} angle={angle}
        penumbra={1} distance={12} decay={2} />
      <group position={position} quaternion={rotation}>
        <mesh raycast={noRaycast}>
          <boxGeometry args={[0.48, 0.12, 0.32]} />
          <meshLambertMaterial color="#303b32" />
        </mesh>
        <mesh position-y={0.065} raycast={noRaycast}>
          <boxGeometry args={[0.36, 0.015, 0.22]} />
          <meshLambertMaterial ref={(material) => { lenses.current[i] = material; }} color="#c9c5b5" emissive="#ffe8c7" emissiveIntensity={0} />
        </mesh>
      </group>
    </group>
  ));
}

// The centre island: kerbed, raised lawn with rounded noses, planted with clipped hedges, crotons and foxtail palms.
const medianKerbs = (() => {
  const k = KERB_HALF;
  const r = MEDIAN.half + k;
  return [
    ...kerbLine([CX - r, MEDIAN.from], [CX - r, MEDIAN.to]),
    ...kerbLine([CX + r, MEDIAN.from], [CX + r, MEDIAN.to]),
    ...kerbArc([CX, MEDIAN.from], r, Math.PI, Math.PI * 2),
    ...kerbArc([CX, MEDIAN.to], r, 0, Math.PI),
  ];
})();

// [z, radius, height, colour]: a repeating rhythm of green domes and red-orange crotons.
const MEDIAN_PLANTS = (() => {
  const rnd = seeded(23);
  const out = [];
  for (let z = MEDIAN.from + 1.5; z <= MEDIAN.to - 1.5; z += 1.9) {
    const step = Math.round((z - MEDIAN.from) / 1.9);
    const croton = step % 6 === 3;
    const flower = step % 6 === 0;
    out.push([z + rnd() * 0.3, croton ? 1 : 0.85, croton ? 1.6 : flower ? 0.7 : 0.9,
      croton ? (rnd() > 0.5 ? '#b4452f' : '#c0623a') : flower ? '#c4bf4c' : rnd() > 0.5 ? '#4f7d3a' : '#5d8a42']);
  }
  return out;
})();

function AvenueMedian() {
  const plants = useRef(null);
  const length = MEDIAN.to - MEDIAN.from;
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    MEDIAN_PLANTS.forEach(([z, r, h, hex], i) => {
      dummy.position.set(CX, TOP + h * 0.42, z);
      dummy.rotation.set(0, i * 1.3, 0);
      dummy.scale.set(r, h, r);
      dummy.updateMatrix();
      plants.current.setMatrixAt(i, dummy.matrix);
      plants.current.setColorAt(i, color.set(hex));
    });
    plants.current.instanceMatrix.needsUpdate = true;
    plants.current.instanceColor.needsUpdate = true;
    plants.current.computeBoundingSphere();
  }, []);
  return (
    <group>
      {/* Raised lawn: a long box with half-round noses, its top level with the kerbs. */}
      <mesh position={[CX, TOP / 2, (MEDIAN.from + MEDIAN.to) / 2]} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[MEDIAN.half * 2, TOP, length]} />
        <meshLambertMaterial color="#6f9450" />
      </mesh>
      {[MEDIAN.from, MEDIAN.to].map((z) => (
        <mesh key={z} position={[CX, TOP / 2, z]} receiveShadow raycast={noRaycast}>
          <cylinderGeometry args={[MEDIAN.half, MEDIAN.half, TOP, 16]} />
          <meshLambertMaterial color="#6f9450" />
        </mesh>
      ))}
      <KerbBlocks blocks={medianKerbs} y={Y - 0.02} />
      <instancedMesh ref={plants} args={[shrubGeometry, null, MEDIAN_PLANTS.length]} castShadow receiveShadow raycast={noRaycast}>
        <meshLambertMaterial vertexColors />
      </instancedMesh>
    </group>
  );
}

// The middle of the MONTE CIELO sign and logo, in world units, for the camera and the click target.
export const ENTRANCE_SIGN = [CX + 2, CZ + 11];

function Entrance({ onActivate, onHover }) {
  return (
    <group>
      {/* Invisible click target over the sign and logo: clicking it opens the entrance guide. */}
      <mesh position={[ENTRANCE_SIGN[0], TOP + 3, ENTRANCE_SIGN[1]]}
        onPointerOver={(event) => { event.stopPropagation(); onHover?.(true); }}
        onPointerOut={() => onHover?.(false)}
        onClick={(event) => { event.stopPropagation(); if (event.delta < 6) onActivate?.(); }}>
        <boxGeometry args={[40, 6.5, 7]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <Paving />
      <NameSign />
      <LaneSign text="ENTRANCE" color="#c8352b" position={[CX - RI + 4.5, TOP, CZ + 3.2]} />
      <LaneSign text="EXIT ONLY" color="#c8352b" position={[CX + RI - 4.5, TOP, CZ + 3.2]} />
      <Shrubs />
      <Palms />
      <ShadeTrees />
      <Gatehouses />
      <AvenueMedian />
      <NorfolkPine position={[CX + 4.5, 0.4, -416.5]} height={7} />
      <Fence />
      <Lamps />
    </group>
  );
}

export default memo(Entrance);
