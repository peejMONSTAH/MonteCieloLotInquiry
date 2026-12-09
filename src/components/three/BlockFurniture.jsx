import { memo, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import LampLighting from './LampLighting';
import { nightState } from './nightRig';
import { BLOCK_BOUNDS } from '../../constants';
import { toWorld } from './world';

const noRaycast = () => null;
const IRON = '#2f373a';
const SLATE = '#4f5659';
const TIMBER = '#916f4c';

// Generate [x, y, rotY] placements in map coordinates for every block's lamp posts and benches.
function buildBlockFurniture() {
  const lamps = [];
  const benches = [];

  const westCol = ['A1', 'C1', 'E1', 'G1', 'I1', 'K1'];
  const aveWest = ['A2', 'C2', 'E2', 'G2', 'I2', 'K2'];
  const aveEast = ['B1', 'D1', 'F1', 'H1', 'J1', 'L1'];
  const eastCol = ['B2', 'D2', 'F2', 'H2', 'J2', 'L2'];

  westCol.forEach((sec) => {
    const { top, bottom } = BLOCK_BOUNDS[sec];
    const x = 170.9;
    lamps.push([x, top + 14], [x, bottom - 14]);
    benches.push([x + 0.3, (top + bottom) / 2, -Math.PI / 2]);
  });

  aveWest.forEach((sec) => {
    const { top, bottom } = BLOCK_BOUNDS[sec];
    const x = 308.4;
    const yStart = sec === 'A2' ? 260 : top + 14;
    const yEnd = bottom - 14;
    lamps.push([x + 0.8, yStart], [x + 0.8, yEnd]);
    benches.push([x - 0.5, (yStart + yEnd) / 2, Math.PI / 2]);
  });

  aveEast.forEach((sec) => {
    const { top, bottom } = BLOCK_BOUNDS[sec];
    const x = 327.3;
    const yStart = sec === 'B1' ? 260 : top + 14;
    const yEnd = bottom - 14;
    lamps.push([x - 0.6, yStart], [x - 0.6, yEnd]);
    benches.push([x + 0.6, (yStart + yEnd) / 2, -Math.PI / 2]);
  });

  eastCol.forEach((sec) => {
    const { top, bottom } = BLOCK_BOUNDS[sec];
    const x = 464.3;
    lamps.push([x, top + 14], [x, bottom - 14]);
    benches.push([x - 0.2, (top + bottom) / 2, Math.PI / 2]);
  });

  // Block M (west road verge and east service verge clear of trees at x = 548)
  lamps.push([479.8, 248], [479.8, 323], [479.8, 398], [544, 246], [544, 403]);
  benches.push([480.2, 285, -Math.PI / 2], [480.2, 360, -Math.PI / 2], [543.8, 323, Math.PI / 2]);

  // Block O (double-tall east lawn block)
  lamps.push(
    [479.8, 462], [479.8, 562], [479.8, 662], [479.8, 775],
    [544, 480], [544, 628], [544, 775],
  );
  benches.push(
    [480.2, 512, -Math.PI / 2], [480.2, 612, -Math.PI / 2], [480.2, 718, -Math.PI / 2],
    [543.8, 552, Math.PI / 2], [543.8, 680, Math.PI / 2],
  );

  // Niche wall Block N (promenades on both West and East faces)
  lamps.push([564.2, 250], [564.2, 323], [564.2, 396], [592.2, 265], [592.2, 380]);
  benches.push(
    [569.5, 286, Math.PI / 2], [569.5, 360, Math.PI / 2],
    [589.5, 286, -Math.PI / 2], [589.5, 360, -Math.PI / 2],
  );

  // Niche wall Block P (promenades on both West and East faces)
  lamps.push(
    [564.2, 460], [564.2, 535], [564.2, 615], [564.2, 692],
    [592.2, 475], [592.2, 575], [592.2, 675],
  );
  benches.push(
    [569.5, 498, Math.PI / 2], [569.5, 575, Math.PI / 2], [569.5, 654, Math.PI / 2],
    [589.5, 515, -Math.PI / 2], [589.5, 635, -Math.PI / 2],
  );

  // One extra lantern per block. Opposite verges share a narrow footpath, so
  // stagger the two sides and leave its centre and the existing benches clear.
  [...westCol, ...aveEast].forEach((section) => {
    const { right, top, bottom } = BLOCK_BOUNDS[section];
    lamps.push([right + 1.1, top + (bottom - top) * 0.38]);
  });
  [...aveWest, ...eastCol].forEach((section) => {
    const { left, top, bottom } = BLOCK_BOUNDS[section];
    lamps.push([left - 1.1, top + (bottom - top) * 0.72]);
  });
  // Fill one gap on each larger block's quieter verge, away from the benches.
  lamps.push([544, 345], [544, 582], [592.2, 323], [592.2, 525]);

  return {
    lamps: lamps.map(([mx, my]) => toWorld(mx, my)),
    benches: benches.map(([mx, my, rot]) => [...toWorld(mx, my), rot]),
  };
}

const unitBox = new THREE.BoxGeometry(1, 1, 1);
const poleGeo = new THREE.CylinderGeometry(0.08, 0.12, 6.0, 8);

const LAMP_PARTS = {
  bases: [[0, 0.175, 0, 0.72, 0.35, 0.72]],
  iron: [
    [0, 5.64, 0, 0.48, 0.12, 0.48],
    [0, 6.32, 0, 0.7, 0.2, 0.7],
  ],
  glass: [[0, 5.96, 0, 0.42, 0.54, 0.42]],
};

// Local bench faces +Z: iron legs/arms and warm timber seat + backrest slats.
const BENCH_IRON_PARTS = [
  [-1.35, 0.43, 0, 0.14, 0.86, 1.02],
  [1.35, 0.43, 0, 0.14, 0.86, 1.02],
  [-1.35, 1.24, -0.45, 0.12, 0.88, 0.12],
  [1.35, 1.24, -0.45, 0.12, 0.88, 0.12],
  [-1.35, 1.15, 0.02, 0.14, 0.1, 0.94],
  [1.35, 1.15, 0.02, 0.14, 0.1, 0.94],
];

const BENCH_WOOD_PARTS = [
  [0, 0.88, 0.26, 3.1, 0.11, 0.42],
  [0, 0.88, -0.2, 3.1, 0.11, 0.42],
  [0, 1.22, -0.42, 3.1, 0.22, 0.1],
  [0, 1.52, -0.42, 3.1, 0.22, 0.1],
];

function populateBoxes(mesh, anchors, parts) {
  const dummy = new THREE.Object3D();
  let idx = 0;
  anchors.forEach(([x, z, rot = 0]) => {
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    parts.forEach(([lx, ly, lz, sx, sy, sz]) => {
      dummy.position.set(x + lx * c + lz * s, ly, z - lx * s + lz * c);
      dummy.rotation.set(0, rot, 0);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
      idx += 1;
    });
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
}

function BlockFurniture() {
  const { lamps, benches } = useMemo(buildBlockFurniture, []);
  const lightAnchors = useMemo(() => lamps.map(([x, z]) => [x, 5.96, z]), [lamps]);
  const lampBase = useRef(null);
  const lampPole = useRef(null);
  const lampIron = useRef(null);
  const lampGlass = useRef(null);
  const benchIron = useRef(null);
  const benchWood = useRef(null);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    lamps.forEach(([x, z], i) => {
      dummy.position.set(x, 3.35, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      lampPole.current.setMatrixAt(i, dummy.matrix);
    });
    lampPole.current.instanceMatrix.needsUpdate = true;
    lampPole.current.computeBoundingSphere();

    populateBoxes(lampBase.current, lamps, LAMP_PARTS.bases);
    populateBoxes(lampIron.current, lamps, LAMP_PARTS.iron);
    populateBoxes(lampGlass.current, lamps, LAMP_PARTS.glass);
    populateBoxes(benchIron.current, benches, BENCH_IRON_PARTS);
    populateBoxes(benchWood.current, benches, BENCH_WOOD_PARTS);
  }, [lamps, benches]);

  useFrame(() => {
    lampGlass.current.material.emissiveIntensity = nightState.lampGlow * 2.5;
  });

  return (
    <group>
      <instancedMesh ref={lampBase} args={[unitBox, null, lamps.length]} castShadow receiveShadow raycast={noRaycast}>
        <meshLambertMaterial color={SLATE} />
      </instancedMesh>
      <instancedMesh name="block-lamp-poles" ref={lampPole} args={[poleGeo, null, lamps.length]} castShadow raycast={noRaycast}>
        <meshLambertMaterial color={IRON} />
      </instancedMesh>
      <instancedMesh ref={lampIron} args={[unitBox, null, lamps.length * LAMP_PARTS.iron.length]} castShadow raycast={noRaycast}>
        <meshLambertMaterial color={IRON} />
      </instancedMesh>
      <instancedMesh name="block-lamp-glass" ref={lampGlass} args={[unitBox, null, lamps.length]} raycast={noRaycast}>
        <meshLambertMaterial color="#e5dfcb" emissive="#ffe1a0" emissiveIntensity={0} />
      </instancedMesh>
      <LampLighting anchors={lightAnchors} />

      <instancedMesh ref={benchIron} args={[unitBox, null, benches.length * BENCH_IRON_PARTS.length]} castShadow receiveShadow raycast={noRaycast}>
        <meshLambertMaterial color={IRON} />
      </instancedMesh>
      <instancedMesh ref={benchWood} args={[unitBox, null, benches.length * BENCH_WOOD_PARTS.length]} castShadow receiveShadow raycast={noRaycast}>
        <meshLambertMaterial color={TIMBER} />
      </instancedMesh>
    </group>
  );
}

export default memo(BlockFurniture);
