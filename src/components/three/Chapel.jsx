import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ROUNDABOUT } from '../../constants';
import ChapelBuilding from './ChapelBuilding';
import { Block, noRaycast, range } from './parts';
import { toWorld } from './world';

// The chapel on the roundabout island: a white modern building with a glass entrance hall
// under a pergola portal, a colonnade wing with a roof deck, a solid tower with an outside
// stair, a striped plaza, wedge bollards, lawns and young trees.
// Local axes: x east, z south, y up. The entrance faces north, towards the main gate.
// The island inside the road ring has a radius of about 19.5 map units.

export const PLAZA_RADIUS = 18.4; // paving, inside the kerb
const KERB = { inner: 18.3, outer: 19.7, height: 1 };
const WHITE = '#f6f5f1';
const METAL = '#3a4145';

// Grey and white diagonal bands, like the plaza paving in the photos.
function useStripes() {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#c9cac6';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#f1f0ec';
    ctx.translate(256, 256);
    ctx.rotate(-Math.PI / 5);
    for (let x = -760; x < 760; x += 34) ctx.fillRect(x, -760, 20, 1520);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }, []);
}

function Plaza() {
  const stripes = useStripes();
  const lawn = '#8fb07c';
  return (
    <group>
      {/* Concrete base under the paving, the paving, then the cement kerb ring */}
      <mesh position={[0, 0.2, 0]} receiveShadow raycast={noRaycast}>
        <cylinderGeometry args={[KERB.inner, KERB.inner, 0.4, 64]} />
        <meshLambertMaterial color="#cfcdc6" />
      </mesh>
      <mesh position={[0, 0.41, 0]} rotation-x={-Math.PI / 2} receiveShadow raycast={noRaycast}>
        <circleGeometry args={[PLAZA_RADIUS, 64]} />
        <meshLambertMaterial map={stripes} />
      </mesh>
      <CementKerb />
      {/* Lawns: the memorial lawn before the entrance, and planted beds around the building */}
      <Block x={[-5.2, 5.2]} y={[0.4, 0.55]} z={[-13.2, -7.6]} color={lawn} shadow={false} />
      <Block x={[-15.6, -7.4]} y={[0.4, 0.55]} z={[-10.6, -7.6]} color={lawn} shadow={false} />
      <Block x={[-15, -4]} y={[0.4, 0.55]} z={[6, 10.5]} color={lawn} shadow={false} />
      <Block x={[7, 14]} y={[0.4, 0.55]} z={[7.6, 11.4]} color={lawn} shadow={false} />
    </group>
  );
}

// Weathered cement: grey with darker blotches and fine grit, for the kerb ring.
function useCement() {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#b4b5b0';
    ctx.fillRect(0, 0, 1024, 64);
    let seed = 7;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 90; i += 1) {
      ctx.fillStyle = `rgba(${random() < 0.5 ? '70,72,68' : '230,230,226'},${0.06 + random() * 0.1})`;
      ctx.beginPath();
      ctx.ellipse(random() * 1024, random() * 64, 8 + random() * 40, 3 + random() * 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 2600; i += 1) {
      ctx.fillStyle = `rgba(60,60,58,${random() * 0.25})`;
      ctx.fillRect(random() * 1024, random() * 64, 1.5, 1.5);
    }
    // Expansion joints between kerb sections.
    ctx.fillStyle = 'rgba(70,70,66,0.55)';
    for (let x = 0; x < 1024; x += 32) ctx.fillRect(x, 0, 2, 64);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.repeat.set(2, 1);
    return texture;
  }, []);
}

// A raised cement kerb ring around the plaza, with a rounded top edge.
function CementKerb() {
  const cement = useCement();
  const geometry = useMemo(() => {
    const { inner, outer, height } = KERB;
    const profile = [
      [inner, 0], [inner, height - 0.15], [inner + 0.15, height], [outer - 0.2, height],
      [outer, height - 0.25], [outer + 0.05, 0],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    return new THREE.LatheGeometry(profile, 128);
  }, []);
  return (
    <mesh geometry={geometry} castShadow receiveShadow raycast={noRaycast}>
      <meshLambertMaterial map={cement} side={THREE.DoubleSide} />
    </mesh>
  );
}

// Bollards as in the photos: two tall white slabs, thicker at the foot, leaning side by side
// on a low white base. They ring the plaza just inside the kerb.
const slabGeometry = (() => {
  const geometry = new THREE.BoxGeometry(0.55, 3.1, 0.95).translate(0, 1.55, 0);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i += 1) {
    if (position.getY(i) > 1.55) position.setX(i, position.getX(i) * 0.55 + 0.08); // taper to the top
  }
  geometry.computeVertexNormals();
  return geometry;
})();
const baseGeometry = new THREE.BoxGeometry(2.3, 0.4, 1.35).translate(0, 0.2, 0);

function Bollards() {
  const slabs = useRef(null);
  const bases = useRef(null);
  const units = useMemo(() => range(0, 337.5, 22.5).map((degrees) => THREE.MathUtils.degToRad(degrees + 11.25)), []);
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    units.forEach((angle, index) => {
      const radial = new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle));
      const tangent = new THREE.Vector3(Math.cos(angle), 0, -Math.sin(angle));
      const centre = radial.clone().multiplyScalar(PLAZA_RADIUS - 1.3).setY(0.41);
      dummy.position.copy(centre);
      dummy.rotation.set(0, angle, 0);
      dummy.updateMatrix();
      bases.current.setMatrixAt(index, dummy.matrix);
      [-0.5, 0.45].forEach((offset, side) => {
        dummy.position.copy(centre).addScaledVector(tangent, offset).setY(0.8);
        dummy.rotation.set(0, angle, 0);
        dummy.rotateZ(-0.16); // both slabs lean the same way
        dummy.updateMatrix();
        slabs.current.setMatrixAt(index * 2 + side, dummy.matrix);
      });
    });
    slabs.current.instanceMatrix.needsUpdate = true;
    bases.current.instanceMatrix.needsUpdate = true;
  }, [units]);
  return (
    <group>
      <instancedMesh ref={bases} args={[baseGeometry, null, units.length]} castShadow receiveShadow raycast={noRaycast}>
        <meshLambertMaterial color="#efeee9" />
      </instancedMesh>
      <instancedMesh ref={slabs} args={[slabGeometry, null, units.length * 2]} castShadow receiveShadow raycast={noRaycast}>
        <meshLambertMaterial color={WHITE} />
      </instancedMesh>
    </group>
  );
}

// The visitor guide board on the plaza, facing arrivals from the main gate.
function useBoardTexture() {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 680;
    const made = new THREE.CanvasTexture(canvas);
    made.colorSpace = THREE.SRGBColorSpace;
    made.anisotropy = 8;
    return made;
  }, []);
  useEffect(() => {
    let active = true;
    const draw = () => {
      if (!active) return;
      const ctx = texture.image.getContext('2d');
      const serif = "'Newsreader Variable', Newsreader, Georgia, serif";
      const sans = "'Source Sans 3', Arial, sans-serif";
      ctx.fillStyle = '#14302a';
      ctx.fillRect(0, 0, 1024, 680);
      ctx.strokeStyle = '#c9a96e';
      ctx.lineWidth = 6;
      ctx.strokeRect(22, 22, 980, 636);
      ctx.fillStyle = '#c9a96e';
      ctx.font = `600 30px ${sans}`;
      ctx.letterSpacing = '8px';
      ctx.fillText('MONTE CIELO ETERNAL GARDENS', 70, 96);
      ctx.letterSpacing = '0px';
      ctx.fillStyle = '#fbfaf6';
      ctx.font = `500 92px ${serif}`;
      ctx.fillText('Visitor guide', 66, 196);
      const steps = [
        ['1', 'Search a loved one by name'],
        ['2', 'Follow the route from the main gate'],
        ['3', 'Or find any lot by its ID'],
      ];
      steps.forEach(([number, text], index) => {
        const y = 300 + index * 110;
        ctx.fillStyle = '#c9a96e';
        ctx.beginPath();
        ctx.arc(100, y - 14, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#14302a';
        ctx.font = `700 40px ${sans}`;
        ctx.textAlign = 'center';
        ctx.fillText(number, 100, y);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#fbfaf6';
        ctx.font = `500 46px ${sans}`;
        ctx.fillText(text, 162, y);
      });
      ctx.fillStyle = 'rgba(251,250,246,0.7)';
      ctx.font = `400 30px ${sans}`;
      ctx.fillText('Use the lot directory on this site to begin.', 70, 628);
      texture.needsUpdate = true;
    };
    draw();
    document.fonts?.ready.then(draw);
    return () => { active = false; };
  }, [texture]);
  return texture;
}

function GuideBoard() {
  const face = useBoardTexture();
  const width = 6;
  const height = width * (680 / 1024);
  return (
    <group position={[10.2, 0.4, -11]} rotation-y={Math.PI - 0.5}>
      {[-width / 2 + 0.4, width / 2 - 0.4].map((x) => (
        <mesh key={x} position={[x, 1.6, -0.12]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.22, 3.2, 0.22]} />
          <meshLambertMaterial color={METAL} />
        </mesh>
      ))}
      <mesh position={[0, 1.6 + height / 2, -0.12]} castShadow raycast={noRaycast}>
        <boxGeometry args={[width + 0.3, height + 0.3, 0.2]} />
        <meshLambertMaterial color={METAL} />
      </mesh>
      <mesh position={[0, 1.6 + height / 2, 0]} raycast={noRaycast}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={face} toneMapped={false} />
      </mesh>
    </group>
  );
}

function YoungTree({ position, scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 1.6, 0]} castShadow raycast={noRaycast}>
        <cylinderGeometry args={[0.12, 0.18, 3.2, 6]} />
        <meshLambertMaterial color="#7d6a52" />
      </mesh>
      {[[0, 4, 0, 1.7], [0.9, 3.5, 0.4, 1.1], [-0.8, 3.6, -0.3, 1.2]].map(([x, y, z, r]) => (
        <mesh key={`${x}${y}`} position={[x, y, z]} castShadow raycast={noRaycast}>
          <icosahedronGeometry args={[r, 1]} />
          <meshLambertMaterial color="#6f9c63" flatShading />
        </mesh>
      ))}
    </group>
  );
}

export default function Chapel({ onActivate, onHover, nightLighting = false }) {
  const [x, z] = toWorld(ROUNDABOUT.x, ROUNDABOUT.y);
  const deck = 7.3; // roof deck level of the hall and wing
  return (
    <group position={[x, 0, z]}>
      {/* Invisible click target over the building, so the whole chapel is one landmark to click. */}
      <mesh position={[0, 8, 0]}
        onPointerOver={(event) => { event.stopPropagation(); onHover?.(true); }}
        onPointerOut={() => onHover?.(false)}
        onClick={(event) => { event.stopPropagation(); if (event.delta < 6) onActivate?.(); }}>
        <cylinderGeometry args={[16.5, 16.5, 16, 32]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <Plaza />
      <GuideBoard />
      <Bollards />

      <group position={[0, 0.4, 0]}>
        <ChapelBuilding nightLighting={nightLighting} />
      </group>

      <YoungTree position={[-9.5, 0.55, -9.2]} />
      <YoungTree position={[15, 0.55, -5.2]} scale={1.1} />
      <YoungTree position={[-10, 0.55, 8.6]} scale={0.9} />
      <YoungTree position={[10.4, 0.55, 9.6]} />
      <YoungTree position={[-14.8, 0.55, 0.2]} scale={0.95} />
      <YoungTree position={[-5.5, 0.55, 11.2]} scale={0.9} />
      <YoungTree position={[5.5, 0.55, 11.8]} scale={1.0} />
    </group>
  );
}
