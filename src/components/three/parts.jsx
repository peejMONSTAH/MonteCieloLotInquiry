import { useLayoutEffect, useMemo, useRef } from 'react';
import { Edges } from '@react-three/drei';
import * as THREE from 'three';

// Small building blocks for the chapel model.

export const noRaycast = () => null;
export const range = (from, to, step) => Array.from({ length: Math.floor((to - from) / step + 1e-6) + 1 }, (_, i) => from + i * step);

export const COLORS = {
  white: '#f7f6f2', shade: '#e3e0d9', groove: '#d6d2c9', edge: '#b3ada1',
  glass: '#2a3439', metal: '#30363a', slate: '#4b5256', wood: '#7a5c41',
};

// Axis-aligned box from its extents: [x1, x2], [y1, y2], [z1, z2]. White boxes get a fine edge
// line so white-on-white surfaces stay legible, as on an architectural model.
export function Block({ x, y, z, color = COLORS.white, shadow = true, edges = color === COLORS.white, material }) {
  return (
    <mesh position={[(x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2]}
      castShadow={shadow} receiveShadow raycast={noRaycast} material={material}>
      <boxGeometry args={[x[1] - x[0], y[1] - y[0], z[1] - z[0]]} />
      {/* Painted white and its shades get a touch of self-light so the building reads white, not grey. */}
      {!material && <meshLambertMaterial color={color} emissive={color === COLORS.white || color === COLORS.shade ? '#33322e' : '#000000'} />}
      {edges && <Edges threshold={15} color={COLORS.edge} />}
    </mesh>
  );
}

// Many identical boxes in one draw call. `items` are [x, y, z, rotationY] of each box's base centre.
export function Repeat({ items, size, color = COLORS.white, tilt = 0, shadow = true }) {
  const mesh = useRef(null);
  const geometry = useMemo(() => new THREE.BoxGeometry(...size).translate(0, size[1] / 2, 0), [size]);
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    items.forEach(([x, y, z, rotation = 0], index) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, rotation, 0);
      dummy.rotateX(tilt);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(index, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [items, tilt]);
  return (
    <instancedMesh ref={mesh} args={[geometry, null, items.length]} castShadow={shadow} receiveShadow raycast={noRaycast}>
      <meshLambertMaterial color={color} emissive={color === COLORS.white ? '#33322e' : '#000000'} />
    </instancedMesh>
  );
}
