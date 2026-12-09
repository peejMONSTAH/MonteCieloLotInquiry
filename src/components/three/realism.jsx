import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GROUND_COLORS } from '../../constants';

// Natural-looking surfaces for the 3D grounds. Everything here is generated once, at load:
// textures and a sky, no per-frame cost and no post-processing, so the map stays smooth.

// The grounds' colours in 3D: real lawn, concrete paths and earth instead of the pale plan colours.
export const NATURAL_GROUND = {
  ...GROUND_COLORS,
  background: '#93ab76',
  turf: '#93ab76',
  verge: '#86a26b',
  soil: '#b6a27f',
  roof: '#d9d0c0',
  road: '#cbc8bf',
  roadEdge: '#aaa69a',
  label: '#2f3b33',
};

export const SKY = { zenith: '#86aed3', horizon: '#e3ebee' };

// A tileable grey noise: fine speckle (grass blades, concrete grit) plus soft blotches.
// Mid-grey on average, so drawn with 'overlay' it adds texture without shifting colours.
export function grainTile(size = 256, seed = 7) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');
  const image = g.createImageData(size, size);
  let s = seed;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  // Soft blotches from a few random waves (tileable because each wave fits the tile).
  const waves = Array.from({ length: 6 }, () => [1 + Math.floor(rand() * 4), 1 + Math.floor(rand() * 4), rand() * 6.28]);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let v = 0;
      for (const [fx, fy, p] of waves) v += Math.sin(((x * fx + y * fy) / size) * 6.283 + p);
      const value = 128 + v * 5 + (rand() - 0.5) * 48;
      const i = (y * size + x) * 4;
      image.data[i] = value;
      image.data[i + 1] = value;
      image.data[i + 2] = value;
      image.data[i + 3] = 255;
    }
  }
  g.putImageData(image, 0, 0);
  return canvas;
}

// Paints grain over a canvas: fine at `fine` px per tile, then broad mottling.
export function addGrain(canvas, fine = 128) {
  const g = canvas.getContext('2d');
  const tile = grainTile();
  g.save();
  g.globalCompositeOperation = 'overlay';
  g.globalAlpha = 0.32;
  const pattern = g.createPattern(tile, 'repeat');
  pattern.setTransform(new DOMMatrix().scale(fine / tile.width));
  g.fillStyle = pattern;
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.globalAlpha = 0.5;
  const broad = g.createPattern(grainTile(256, 99), 'repeat');
  broad.setTransform(new DOMMatrix().scale((fine * 9) / 256));
  g.fillStyle = broad;
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.restore();
}

// Lawn that runs past the map to the horizon, so the park sits in a landscape, not on a table.
export function Field({ size = 9000 }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const g = canvas.getContext('2d');
    g.fillStyle = NATURAL_GROUND.turf;
    g.fillRect(0, 0, 256, 256);
    addGrain(canvas, 256);
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(size / 40, size / 40);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [size]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={-0.06} receiveShadow raycast={() => null}>
      <planeGeometry args={[size, size]} />
      <meshLambertMaterial map={texture} />
    </mesh>
  );
}

// A gradient sky on a dome: deeper blue overhead, hazy near the horizon (matching the fog).
const skyShader = {
  uniforms: { zenith: { value: new THREE.Color(SKY.zenith) }, horizon: { value: new THREE.Color(SKY.horizon) } },
  vertexShader: 'varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform vec3 zenith; uniform vec3 horizon; varying vec3 vDir;
    void main() { float h = clamp(vDir.y, 0.0, 1.0); gl_FragColor = vec4(mix(horizon, zenith, pow(h, 0.55)), 1.0); }`,
};

export function SkyDome() {
  const material = useMemo(() => new THREE.ShaderMaterial({ ...skyShader, side: THREE.BackSide, depthWrite: false, fog: false }), []);
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh material={material} renderOrder={-1} raycast={() => null} frustumCulled={false}>
      <sphereGeometry args={[5200, 32, 16]} />
    </mesh>
  );
}

// A tiling surface (lawn, concrete) of one colour with grain. `repeat` is the tile size in world units.
export function surfaceTexture(color, repeat = 40) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  g.fillStyle = color;
  g.fillRect(0, 0, 256, 256);
  addGrain(canvas, 256);
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / repeat, 1 / repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// An irregular, smooth blob for shrubs and canopies: a sphere pushed in and out by a fixed pattern.
export function lumpyGeometry(detail = 2, amount = 0.09, flatten = 0.7) {
  const geometry = mergeVertices(new THREE.IcosahedronGeometry(1, detail));
  const p = geometry.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 1) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(1 + amount * (Math.sin(v.x * 5.1) + Math.sin(v.y * 4.3 + 1) + Math.sin(v.z * 6.7 + 2)));
    if (v.y < 0) v.y *= flatten;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}
