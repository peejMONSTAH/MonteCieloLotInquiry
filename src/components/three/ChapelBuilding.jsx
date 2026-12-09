import { memo, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import LampLighting from './LampLighting';
import { nightState } from './nightRig';
import { Block, COLORS, Repeat, noRaycast, range } from './parts';

// The chapel building, after the photos: a white modern chapel with
// - an entrance hall: glass curtain wall with a lit interior and pews, a balcony and recessed upper
//   room, all framed by a tall white portal carrying a pergola;
// - a west wing: glazed below, white band above, a thin overhanging roof slab with a railed roof
//   deck, and a colonnade of slender square pillars along its front and side;
// - an east tower: solid white with groove lines, small framed windows and doors, and an outside
//   stair with handrails up to a door at the landing.
// Local axes: x east, z south (the entrance faces north, -z), y up from the top of the plaza.

const glassMaterial = new THREE.MeshLambertMaterial({
  color: '#6f8792', transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide,
});
const tintedGlassMaterial = new THREE.MeshLambertMaterial({ color: '#33414a', emissive: '#0d1519', side: THREE.DoubleSide });
const interiorMaterial = new THREE.MeshLambertMaterial({ color: '#efe3cb', emissive: '#6e5636', side: THREE.BackSide });
const lampMaterial = new THREE.MeshBasicMaterial({ color: '#ffe6b0' });
const CHAPEL_LAMPS = [[-6.6, 6.1, -12.2], [6.6, 6.1, -12.2]];

const { white: WHITE, shade: SHADE, groove: GROOVE, metal: METAL, slate: SLATE } = COLORS;

const PLINTH = 0.3;
const HALL = { x: [-5.4, 5.4], front: -4.2, back: 3.6, glassTop: 6.2 };
const PORTAL = { x: [-6.8, 6.8], wall: 1.4, z: [-6.6, 4.4], height: 14.2 };
const SLAB = [6.2, 7]; // first-floor slab of the hall
const WING = { x: [-13, -6.8], z: [-3.4, 3.8], glassTop: 4.8, roof: [6.6, 7.05], slab: { x: [-15.2, -6.8], z: [-6, 4.6] } };
const TOWER = { x: [6.8, 12.6], z: [-2.4, 6.4], height: 16.8 };
const STAIR = { x: [12.8, 14.4], bottom: 7, steps: 13, rise: 0.56, run: 0.62 };

// A glass curtain wall in the plane z = `at` (or x = `at` when `along` is 'z'), with mullions and transoms.
function CurtainWall({ along = 'x', at, span, top, pitch = 1.35, transoms = [2.9], frame = 0.12, material = glassMaterial }) {
  const [a, b] = span;
  const mullions = useMemo(() => range(a, b, (b - a) / Math.round((b - a) / pitch))
    .map((u) => (along === 'x' ? [u, 0, at] : [at, 0, u])), [a, b, at, along, pitch]);
  const across = (u1, u2, y1, y2) => (along === 'x'
    ? <Block key={`${y1}`} x={[u1, u2]} y={[y1, y2]} z={[at - frame, at + frame]} color={METAL} shadow={false} />
    : <Block key={`${y1}`} x={[at - frame, at + frame]} y={[y1, y2]} z={[u1, u2]} color={METAL} shadow={false} />);
  return (
    <group>
      <mesh position={along === 'x' ? [(a + b) / 2, top / 2, at] : [at, top / 2, (a + b) / 2]}
        rotation-y={along === 'x' ? 0 : Math.PI / 2} material={material} raycast={noRaycast} renderOrder={2}>
        <planeGeometry args={[b - a, top]} />
      </mesh>
      <Repeat items={mullions} size={along === 'x' ? [0.12, top, 0.24] : [0.24, top, 0.12]} color={METAL} shadow={false} />
      {[0, ...transoms, top - 0.14].map((y) => across(a, b, y, y + 0.14))}
    </group>
  );
}

// A balustrade from (x1, z1) to (x2, z2) standing at height y: rails, posts and fine balusters.
function Railing({ from, to, y, height = 1.1 }) {
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const length = Math.hypot(dx, dz);
  const angle = Math.atan2(dx, dz);
  const at = (d) => [from[0] + (dx * d) / length, y, from[1] + (dz * d) / length];
  const balusters = useMemo(() => range(0, length, 0.3).map(at), [length]); // eslint-disable-line react-hooks/exhaustive-deps
  const posts = useMemo(() => range(0, length, length / Math.max(1, Math.round(length / 2.4))).map(at), [length]); // eslint-disable-line react-hooks/exhaustive-deps
  const rail = (h, size) => (
    <mesh position={[(from[0] + to[0]) / 2, y + h, (from[1] + to[1]) / 2]} rotation-y={angle} raycast={noRaycast} castShadow>
      <boxGeometry args={[size, size, length]} />
      <meshLambertMaterial color={METAL} />
    </mesh>
  );
  return (
    <group>
      {rail(height, 0.1)}
      {rail(0.12, 0.06)}
      <Repeat items={balusters} size={[0.035, height, 0.035]} color={METAL} shadow={false} />
      <Repeat items={posts} size={[0.09, height, 0.09]} color={METAL} />
    </group>
  );
}

// A framed dark door in the plane z = `at` (facing -z) or x = `at` (facing +x).
function Door({ along = 'x', at, span, top, color = '#262c30' }) {
  const [a, b] = span;
  const frame = 0.14;
  return along === 'x' ? (
    <group>
      <Block x={[a - frame, b + frame]} y={[0, top + frame]} z={[at - 0.06, at + 0.02]} color={GROOVE} shadow={false} edges={false} />
      <Block x={[a, b]} y={[0, top]} z={[at - 0.1, at]} color={color} shadow={false} />
    </group>
  ) : (
    <group>
      <Block x={[at - 0.02, at + 0.06]} y={[0, top + frame]} z={[a - frame, b + frame]} color={GROOVE} shadow={false} edges={false} />
      <Block x={[at, at + 0.1]} y={[0, top]} z={[a, b]} color={color} shadow={false} />
    </group>
  );
}

function EntranceHall() {
  const [x1, x2] = HALL.x;
  const pergola = useMemo(() => range(x1 + 0.3, x2 - 0.3, 0.6).map((x) => [x, 13.2, -1.1]), [x1, x2]);
  const pews = useMemo(() => range(-2.6, 1.8, 0.95).flatMap((z) => [[-2.2, 0, z], [2.2, 0, z]]), []);
  return (
    <group>
      {/* Lit interior seen through the glass, with an aisle between two banks of pews and an altar wall */}
      <mesh position={[0, HALL.glassTop / 2, (HALL.front + HALL.back) / 2]} material={interiorMaterial} raycast={noRaycast}>
        <boxGeometry args={[x2 - x1 - 0.1, HALL.glassTop - 0.05, HALL.back - HALL.front - 0.1]} />
      </mesh>
      <Repeat items={pews} size={[3, 0.75, 0.45]} color={COLORS.wood} shadow={false} />
      <Block x={[-1.4, 1.4]} y={[0, 1]} z={[2.6, 3.3]} color="#ffffff" shadow={false} />
      <Block x={[-0.08, 0.08]} y={[2, 4.6]} z={[3.4, 3.5]} color="#b08d57" shadow={false} edges={false} />
      <Block x={[-0.8, 0.8]} y={[3.7, 3.86]} z={[3.4, 3.5]} color="#b08d57" shadow={false} edges={false} />

      {/* Front curtain wall with a framed double door in the middle bay */}
      <CurtainWall at={HALL.front} span={HALL.x} top={HALL.glassTop} pitch={1.8} />
      <Block x={[-1.35, 1.35]} y={[0, 3.2]} z={[HALL.front - 0.18, HALL.front - 0.06]} color={METAL} shadow={false} />
      <Block x={[-1.2, -0.06]} y={[0.06, 3.1]} z={[HALL.front - 0.2, HALL.front - 0.17]} material={glassMaterial} shadow={false} edges={false} />
      <Block x={[0.06, 1.2]} y={[0.06, 3.1]} z={[HALL.front - 0.2, HALL.front - 0.17]} material={glassMaterial} shadow={false} edges={false} />
      <Block x={[-0.5, -0.12]} y={[1.5, 1.58]} z={[HALL.front - 0.3, HALL.front - 0.2]} color="#c9a96e" shadow={false} edges={false} />
      <Block x={[0.12, 0.5]} y={[1.5, 1.58]} z={[HALL.front - 0.3, HALL.front - 0.2]} color="#c9a96e" shadow={false} edges={false} />
      <Block x={HALL.x} y={[0, HALL.glassTop]} z={[HALL.back - 0.1, PORTAL.z[1]]} />

      {/* First-floor slab with a shaded soffit, then the balcony and the recessed upper room */}
      <Block x={HALL.x} y={SLAB} z={[PORTAL.z[0] + 0.2, PORTAL.z[1]]} />
      <Block x={HALL.x} y={[SLAB[0] - 0.05, SLAB[0]]} z={[PORTAL.z[0] + 0.2, HALL.front]} color={SHADE} shadow={false} edges={false} />
      <Block x={HALL.x} y={[SLAB[1], 12.2]} z={[0.6, PORTAL.z[1]]} />
      <group position={[0, SLAB[1], 0]}>
        <CurtainWall at={0.5} span={[-3.6, 3.6]} top={4.4} pitch={1.2} transoms={[]} material={tintedGlassMaterial} />
      </group>
      <Railing from={[x1 + 0.1, -6.15]} to={[x2 - 0.1, -6.15]} y={SLAB[1]} />

      {/* The portal: two deep side walls and two beams, with inner reveals and a pergola on top */}
      {[[PORTAL.x[0], PORTAL.x[0] + PORTAL.wall], [PORTAL.x[1] - PORTAL.wall, PORTAL.x[1]]].map((x) => (
        <Block key={x[0]} x={x} y={[0, PORTAL.height]} z={PORTAL.z} />
      ))}
      <Block x={PORTAL.x} y={[13, PORTAL.height]} z={[PORTAL.z[0], PORTAL.z[0] + 1.2]} />
      <Block x={PORTAL.x} y={[13, PORTAL.height]} z={[PORTAL.z[1] - 1.2, PORTAL.z[1]]} />
      <Repeat items={pergola} size={[0.16, 0.34, 9.8]} />
      {[-3.6, 0, 2.2].map((z) => <Block key={z} x={HALL.x} y={[12.9, 13.2]} z={[z - 0.15, z + 0.15]} />)}
      <Block x={[PORTAL.x[0] - 0.06, PORTAL.x[0]]} y={[11, 11.9]} z={[-5.6, -3.6]} color={COLORS.glass} shadow={false} edges={false} />
    </group>
  );
}

function WestWing() {
  const { x, z, glassTop, roof, slab } = WING;
  const pillars = useMemo(() => [
    ...range(-14.85, -7.45, 1.1).map((px) => [px, 0, -5.55]),
    ...range(-4.45, 4.2, 1.1).map((pz) => [-14.85, 0, pz]),
  ], []);
  return (
    <group>
      <mesh position={[(x[0] + x[1]) / 2, glassTop / 2, (z[0] + z[1]) / 2]} material={interiorMaterial} raycast={noRaycast}>
        <boxGeometry args={[x[1] - x[0] - 0.1, glassTop - 0.05, z[1] - z[0] - 0.1]} />
      </mesh>
      <CurtainWall at={z[0]} span={x} top={glassTop} pitch={1.25} transoms={[2.4]} />
      <CurtainWall along="z" at={x[0]} span={z} top={glassTop} pitch={1.2} transoms={[2.4]} />
      <Door at={z[0] - 0.12} span={[-8.6, -7.3]} top={3.2} />
      <Block x={[x[0] - 0.2, x[1]]} y={[glassTop, roof[0]]} z={[z[0] - 0.2, z[1] + 0.2]} />
      <Block x={[x[0] - 0.24, x[1]]} y={[glassTop + 0.55, glassTop + 0.62]} z={[z[0] - 0.24, z[1] + 0.24]} color={GROOVE} shadow={false} edges={false} />
      <Block x={x} y={[0, roof[0]]} z={[z[1], z[1] + 0.8]} />

      {/* Thin roof slab overhanging the colonnade, with a shaded soffit and the roof-deck railing */}
      <Block x={slab.x} y={roof} z={slab.z} />
      <Block x={slab.x} y={[roof[0] - 0.04, roof[0]]} z={slab.z} color={SHADE} shadow={false} edges={false} />
      <Repeat items={pillars} size={[0.42, roof[0], 0.42]} />
      <Repeat items={pillars} size={[0.6, 0.18, 0.6]} color={SHADE} shadow={false} />
      <Railing from={[slab.x[0] + 0.25, slab.z[0] + 0.25]} to={[slab.x[1] - 0.2, slab.z[0] + 0.25]} y={roof[1]} />
      <Railing from={[slab.x[0] + 0.25, slab.z[0] + 0.25]} to={[slab.x[0] + 0.25, slab.z[1] - 0.25]} y={roof[1]} />
    </group>
  );
}

function Tower({ bulbMaterial = lampMaterial }) {
  const { x, z, height } = TOWER;
  const grooves = [5.6, 11.2];
  return (
    <group>
      <Block x={x} y={[0, height]} z={z} />
      {/* Parapet cap and recessed groove lines wrapping the tower */}
      <Block x={[x[0] - 0.12, x[1] + 0.12]} y={[height, height + 0.45]} z={[z[0] - 0.12, z[1] + 0.12]} color={SHADE} />
      {grooves.map((y) => (
        <Block key={y} x={[x[0] + 0.01, x[1] + 0.03]} y={[y, y + 0.07]} z={[z[0] - 0.03, z[1] + 0.03]} color={GROOVE} shadow={false} edges={false} />
      ))}
      <Block x={[10.9, 10.97]} y={[0, height]} z={[z[0] - 0.03, z[0]]} color={GROOVE} shadow={false} edges={false} />

      {/* Small framed windows near the top, a door at the base and one at the stair landing */}
      <Block x={[8, 10.4]} y={[14, 15.1]} z={[z[0] - 0.08, z[0] + 0.02]} color={GROOVE} shadow={false} edges={false} />
      <Block x={[8.12, 10.28]} y={[14.12, 14.98]} z={[z[0] - 0.12, z[0]]} color={COLORS.glass} shadow={false} edges={false} />
      <Block x={[x[1] - 0.02, x[1] + 0.08]} y={[14, 15.1]} z={[2.2, 4.4]} color={GROOVE} shadow={false} edges={false} />
      <Block x={[x[1], x[1] + 0.12]} y={[14.12, 14.98]} z={[2.32, 4.28]} color={COLORS.glass} shadow={false} edges={false} />
      <Door at={z[0]} span={[11.2, 12.2]} top={3.4} />
      <mesh position={[11.7, 3.95, z[0] - 0.15]} material={bulbMaterial} raycast={noRaycast}>
        <boxGeometry args={[0.36, 0.2, 0.2]} />
      </mesh>
      <group position={[0, STAIR.steps * STAIR.rise, 0]}>
        <Door along="z" at={x[1]} span={[-2.2, -1.1]} top={2.9} />
      </group>
    </group>
  );
}

function Stair() {
  const { x, bottom, steps, rise, run } = STAIR;
  const cx = (x[0] + x[1]) / 2;
  const width = x[1] - x[0];
  const top = steps * rise;
  const landing = [bottom - steps * run - 1.4, bottom - steps * run + 0.1];
  const slope = Math.atan2(rise, run);
  const length = Math.hypot(steps * rise, steps * run);
  const treads = useMemo(() => range(0, steps - 1, 1).map((i) => [cx, (i + 1) * rise - 0.08, bottom - (i + 0.5) * run]), [cx, bottom, steps, rise, run]);
  const risers = useMemo(() => range(0, steps - 1, 1).map((i) => [cx, i * rise, bottom - i * run]), [cx, bottom, steps, rise, run]);
  const balusters = (side) => range(0, steps - 1, 1).map((i) => [side, (i + 0.5) * rise + 0.04, bottom - (i + 0.5) * run]);
  const stringer = (side) => (
    <mesh position={[side, top / 2 - 0.25, bottom - (steps * run) / 2]} rotation-x={slope} castShadow receiveShadow raycast={noRaycast}>
      <boxGeometry args={[0.14, 0.5, length + 0.4]} />
      <meshLambertMaterial color={SLATE} />
    </mesh>
  );
  const handrail = (side) => (
    <mesh position={[side, top / 2 + 1.05, bottom - (steps * run) / 2]} rotation-x={slope} castShadow raycast={noRaycast}>
      <boxGeometry args={[0.08, 0.08, length + 0.3]} />
      <meshLambertMaterial color={METAL} />
    </mesh>
  );
  return (
    <group>
      <Repeat items={treads} size={[width, 0.08, run + 0.06]} color="#3f464a" />
      <Repeat items={risers} size={[width - 0.1, rise, 0.06]} color={SLATE} shadow={false} />
      {stringer(x[0] + 0.07)}
      {stringer(x[1] - 0.07)}
      <Block x={x} y={[top - 0.25, top]} z={landing} color="#3f464a" edges={false} />
      <Block x={[x[1] - 0.25, x[1]]} y={[0, top - 0.25]} z={[landing[0], landing[0] + 0.25]} color={SLATE} edges={false} />
      {handrail(x[1])}
      <Repeat items={balusters(x[1])} size={[0.04, 1.05, 0.04]} color={METAL} shadow={false} />
      <Railing from={[x[1], landing[1]]} to={[x[1], landing[0]]} y={top} height={1.05} />
      <Railing from={[x[1], landing[0]]} to={[x[0] - 0.05, landing[0]]} y={top} height={1.05} />
    </group>
  );
}

function Lamp({ position, material = lampMaterial }) {
  return (
    <group position={position}>
      <Block x={[-0.35, 0.35]} y={[0, 0.35]} z={[-0.35, 0.35]} color={SLATE} edges={false} />
      <mesh position={[0, 3.2, 0]} castShadow raycast={noRaycast}>
        <cylinderGeometry args={[0.07, 0.1, 6.2, 8]} />
        <meshLambertMaterial color={METAL} />
      </mesh>
      <Block x={[-0.32, 0.32]} y={[6.2, 6.4]} z={[-0.32, 0.32]} color={METAL} edges={false} />
      <mesh position={[0, 5.95, 0]} material={material} raycast={noRaycast}>
        <boxGeometry args={[0.4, 0.5, 0.4]} />
      </mesh>
    </group>
  );
}

function ChapelBuilding({ nightLighting = false }) {
  const bulbMaterial = useMemo(() => nightLighting
    ? new THREE.MeshLambertMaterial({ color: '#e5dfcb', emissive: '#ffe1a0', emissiveIntensity: 0 })
    : lampMaterial, [nightLighting]);
  useEffect(() => () => { if (bulbMaterial !== lampMaterial) bulbMaterial.dispose(); }, [bulbMaterial]);
  useFrame(() => { if (nightLighting) bulbMaterial.emissiveIntensity = nightState.lampGlow * 2.5; });
  return (
    <group>
      {/* White plinth step under the whole building */}
      <Block x={[-15.5, 12.9]} y={[0, PLINTH]} z={[-6.9, 6.7]} color={SHADE} />
      <group position={[0, PLINTH, 0]}>
        <EntranceHall />
        <WestWing />
        <Tower bulbMaterial={bulbMaterial} />
        <Stair />
      </group>

      {/* Memorial cross on the entrance lawn, on a low stone base */}
      <Block x={[-0.55, 0.55]} y={[0.15, 0.55]} z={[-10.95, -9.85]} color={SHADE} />
      <Block x={[-0.11, 0.11]} y={[0.55, 9.6]} z={[-10.51, -10.29]} color={METAL} edges={false} />
      <Block x={[-1.35, 1.35]} y={[7.55, 7.77]} z={[-10.51, -10.29]} color={METAL} edges={false} />

      <Lamp position={[-6.6, 0.15, -12.2]} material={bulbMaterial} />
      <Lamp position={[6.6, 0.15, -12.2]} material={bulbMaterial} />
      {nightLighting && <LampLighting anchors={CHAPEL_LAMPS} lightCount={2} groundY={0.04} radius={18} power={80} />}
    </group>
  );
}

export default memo(ChapelBuilding);
