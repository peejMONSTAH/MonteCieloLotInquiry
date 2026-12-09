import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ROUNDABOUT } from '../../constants';
import { toWorld } from './world';
import { surfaceTexture } from './realism';

// Precast concrete kerbs: 1 m blocks with a sloped, rounded top and a thin joint between them,
// laid along the edges of every road. All blocks are one instanced mesh, so they cost one draw.

const BLOCK = 2; // block length, map units (1 m)
const JOINT = 0.07;
export const KERB_HALF = 0.35; // half the kerb's width

// The kerb's cross-section: a 35 cm base rising to a rounded 18 cm-high top.
const kerbGeometry = (() => {
  const shape = new THREE.Shape([[-0.35, 0], [0.35, 0], [0.33, 0.24], [0.24, 0.36], [0.1, 0.4], [-0.1, 0.4], [-0.24, 0.36], [-0.33, 0.24]]
    .map(([x, y]) => new THREE.Vector2(x, y)));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 1 });
  geometry.translate(0, 0, -0.5);
  geometry.computeVertexNormals();
  return geometry;
})();

// Blocks along a straight line from a to b: [x, z, rotationY, length].
export function kerbLine([x1, z1], [x2, z2], keep = () => true) {
  const length = Math.hypot(x2 - x1, z2 - z1);
  const count = Math.max(1, Math.round(length / BLOCK));
  const size = length / count;
  const rotation = Math.atan2(x2 - x1, z2 - z1);
  const blocks = [];
  for (let i = 0; i < count; i += 1) {
    const t = (i + 0.5) / count;
    const x = x1 + (x2 - x1) * t;
    const z = z1 + (z2 - z1) * t;
    if (keep(x, z)) blocks.push([x, z, rotation, size]);
  }
  return blocks;
}

// Blocks around an arc (angles: x = cx + r cos a, z = cz + r sin a).
export function kerbArc([cx, cz], r, from, to, keep = () => true) {
  const length = Math.abs(to - from) * r;
  const count = Math.max(2, Math.round(length / BLOCK));
  const blocks = [];
  for (let i = 0; i < count; i += 1) {
    const a = from + ((to - from) * (i + 0.5)) / count;
    const x = cx + r * Math.cos(a);
    const z = cz + r * Math.sin(a);
    // Tangent direction, for the block's rotation; slightly long so the curve has no gaps.
    if (keep(x, z)) blocks.push([x, z, Math.atan2(-Math.sin(a), Math.cos(a)), (length / count) * 1.02]);
  }
  return blocks;
}

export const KerbBlocks = memo(({ blocks, y = 0 }) => {
  const mesh = useRef(null);
  const texture = useMemo(() => surfaceTexture('#cdcac2', 3), []);
  useEffect(() => () => texture.dispose(), [texture]);
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    blocks.forEach(([x, z, rotation, length], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, rotation, 0);
      dummy.scale.set(1, 1, Math.max(0.1, length - JOINT));
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [blocks, y]);
  return (
    <instancedMesh ref={mesh} args={[kerbGeometry, null, blocks.length]} receiveShadow raycast={() => null}>
      <meshLambertMaterial map={texture} />
    </instancedMesh>
  );
});

// ─── The park's roads ───────────────────────────────────────────────────────

// The access roads (map coordinates, 11 units wide) and the paths that open off them.
const ROADS = [
  [[318, 18], [318, 188]], [[318, 252], [318, 809]], [[163, 222], [284, 222]], [[352, 222], [600, 222]], [[600, 222], [600, 716]],
  [[163, 222], [163, 811]], [[163, 811], [472, 811]], [[163, 427], [600, 427]], [[472, 222], [472, 811]], [[556, 222], [556, 690]],
];
const ROAD_HALF = 5.5;
const PATHS = [
  [[238, 321], [238, 805], 2.2], [[396, 226], [396, 805], 2.2], [[172, 321], [466, 321], 2.2], [[172, 531], [466, 531], 2.2],
  [[172, 622], [466, 622], 2.2], [[172, 716], [466, 716], 2.2], [[238, 222], [238, 321], 3.2],
];

function distanceToSegment([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

function roadKerbs() {
  const ring = [ROUNDABOUT.x, ROUNDABOUT.y];
  const ringOuter = ROUNDABOUT.radius + ROAD_HALF;
  const ringInner = ROUNDABOUT.radius - ROAD_HALF;
  // Leave a gap wherever the point is on another road, a path, or the roundabout.
  const open = (p, skip = -1) => ROADS.some((road, i) => i !== skip && distanceToSegment(p, road[0], road[1]) < ROAD_HALF + 0.2)
    || PATHS.some(([a, b, half]) => distanceToSegment(p, a, b) < half + 0.4)
    || (Math.hypot(p[0] - ring[0], p[1] - ring[1]) > ringInner - 1 && Math.hypot(p[0] - ring[0], p[1] - ring[1]) < ringOuter + 0.3);
  const joined = (p, skip) => ROADS.some((road, i) => i !== skip && distanceToSegment(p, road[0], road[1]) < ROAD_HALF + 1)
    || Math.abs(Math.hypot(p[0] - ring[0], p[1] - ring[1]) - ROUNDABOUT.radius) < ROAD_HALF + 1;
  const off = ROAD_HALF + KERB_HALF;
  const blocks = [];
  ROADS.forEach(([a, b], i) => {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ux = (b[0] - a[0]) / length;
    const uy = (b[1] - a[1]) / length;
    // Run the edges on through corners and junctions; the gaps are cut out afterwards.
    const start = joined(a, i) ? off : 0;
    const end = joined(b, i) ? off : 0;
    [-1, 1].forEach((side) => {
      const p1 = [a[0] - ux * start - uy * off * side, a[1] - uy * start + ux * off * side];
      const p2 = [b[0] + ux * end - uy * off * side, b[1] + uy * end + ux * off * side];
      blocks.push(...kerbLine(toWorld(...p1), toWorld(...p2), (x, z) => !open([x + 311.5, z + 410], i)));
    });
  });
  // Around the outside of the roundabout.
  const [cx, cz] = toWorld(...ring);
  blocks.push(...kerbArc([cx, cz], ringOuter + KERB_HALF, 0, Math.PI * 2,
    (x, z) => !ROADS.some(([a, b]) => distanceToSegment([x + 311.5, z + 410], a, b) < ROAD_HALF + 0.3)));
  return blocks;
}

export const RoadKerbs = memo(() => {
  const blocks = useMemo(roadKerbs, []);
  return <KerbBlocks blocks={blocks} />;
});
