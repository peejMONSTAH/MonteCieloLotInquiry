import { Component, Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { ROUNDABOUT } from '../constants';
import Chapel from './three/Chapel';
import { toWorld } from './three/world';

class CanvasFallback extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

const MOODS = {
  dusk: {
    label: 'Evening',
    sky: '#10241f',
    fog: '#10241f',
    hemi: ['#7ea09a', '#1d2b24', 1.1],
    sunPos: [-28, 22, -32],
    sunColor: '#f6cfa0',
    sunIntensity: 1.5,
    turf: '#3e5347',
    road: '#34403e',
  },
  daylight: {
    label: 'Morning',
    sky: '#dce6e4',
    fog: '#dce6e4',
    hemi: ['#e6f1ff', '#7d8c66', 1.75],
    sunPos: [-32, 36, -24],
    sunColor: '#fff1db',
    sunIntensity: 1.9,
    turf: '#b8c8a9',
    road: '#b7c1be',
  },
};

const SURROUNDING_TREES = [
  [-40, -20, 7.2], [-34, -42, 8.0], [-24, -56, 6.8], [-44, 18, 7.5],
  [40, -20, 7.2], [34, -42, 8.0], [24, -56, 6.8], [44, 18, 7.5],
  [-28, 44, 7.0], [28, 44, 7.0],
];

function GroveTree({ x, z, radius, dusk }) {
  const trunk = radius * 0.85;
  const leaf = dusk ? '#3f6346' : '#5f8252';
  const crown = dusk ? '#4c7352' : '#6f925f';
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, trunk / 2, 0]} castShadow>
        <cylinderGeometry args={[radius * 0.14, radius * 0.22, trunk, 7]} />
        <meshLambertMaterial color="#5e4b3a" />
      </mesh>
      <mesh position={[0, trunk + radius * 0.65, 0]} castShadow receiveShadow>
        <icosahedronGeometry args={[radius * 0.78, 1]} />
        <meshLambertMaterial color={leaf} flatShading />
      </mesh>
      <mesh position={[radius * 0.35, trunk + radius * 0.45, radius * 0.2]} castShadow receiveShadow>
        <icosahedronGeometry args={[radius * 0.56, 1]} />
        <meshLambertMaterial color={crown} flatShading />
      </mesh>
    </group>
  );
}

function ChapelStage({ mood }) {
  const [cx, cz] = toWorld(ROUNDABOUT.x, ROUNDABOUT.y);
  const spec = MOODS[mood];

  return (
    <>
      <color attach="background" args={[spec.sky]} />
      <fog attach="fog" args={[spec.fog, 55, 165]} />
      <hemisphereLight args={spec.hemi} />
      <directionalLight
        position={spec.sunPos}
        intensity={spec.sunIntensity}
        color={spec.sunColor}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
        shadow-camera-near={5}
        shadow-camera-far={120}
      />

      {/* Surrounding roundabout road ring and manicured lawn apron */}
      <mesh position={[0, -0.05, 0]} rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[140, 64]} />
        <meshLambertMaterial color={spec.turf} />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation-x={-Math.PI / 2} receiveShadow>
        <ringGeometry args={[19.6, 33, 64]} />
        <meshLambertMaterial color={spec.road} />
      </mesh>

      {/* Center the real Chapel model on the stage origin */}
      <group position={[-cx, 0, -cz]}>
        <Chapel />
      </group>

      {SURROUNDING_TREES.map(([tx, tz, r]) => (
        <GroveTree key={`${tx},${tz}`} x={tx} z={tz} radius={r} dusk={mood === 'dusk'} />
      ))}
    </>
  );
}

export default function ChapelPreview3D({ onOpenChapel }) {
  const [mood, setMood] = useState('dusk');
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  const poster = (
    <img
      src="/intro/chapel.jpg"
      alt="3D architectural view of the Monte Cielo Chapel on the roundabout"
      className="h-full w-full object-cover"
    />
  );

  return (
    <div className="group relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-white/15 bg-deep shadow-float lg:aspect-[5/4]">
      <CanvasFallback fallback={poster}>
        <Suspense fallback={poster}>
          <Canvas
            shadows
            dpr={[1, 2]}
            camera={{ position: [24, 17, -34], fov: 34, near: 0.5, far: 240 }}
            gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
            className="h-full w-full cursor-grab active:cursor-grabbing"
          >
            <ChapelStage mood={mood} />
            <OrbitControls
              target={[0, 5.2, 0]}
              enableZoom={false}
              enablePan={false}
              autoRotate={!reducedMotion}
              autoRotateSpeed={0.55}
              minPolarAngle={0.42}
              maxPolarAngle={Math.PI / 2 - 0.08}
            />
          </Canvas>
        </Suspense>
      </CanvasFallback>

      {/* Architectural HUD bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-4">
        <span className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/15 bg-deep/70 px-3 py-1 text-[0.6875rem] font-medium tracking-[0.14em] text-ivory/85 backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-brass-light" />
          LIVE 3D · DRAG TO ORBIT
        </span>
        <div
          role="group"
          aria-label="Lighting mood"
          className="pointer-events-auto inline-flex rounded-full border border-white/15 bg-deep/70 p-0.5 text-xs backdrop-blur-md"
        >
          {Object.entries(MOODS).map(([key, spec]) => (
            <button
              key={key}
              type="button"
              onClick={() => setMood(key)}
              aria-pressed={mood === key}
              className={`rounded-full px-3 py-1 font-medium transition ${
                mood === key ? 'bg-ivory text-canopy' : 'text-ivory/75 hover:text-ivory'
              }`}
            >
              {spec.label}
            </button>
          ))}
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-gradient-to-t from-deep/90 via-deep/45 to-transparent px-5 pb-4 pt-12">
        <div>
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-brass-light">
            Roundabout sanctuary
          </p>
          <p className="mt-0.5 font-display text-xl text-ivory">The Monte Cielo Chapel</p>
        </div>
        <button
          type="button"
          onClick={onOpenChapel}
          className="pointer-events-auto shrink-0 rounded-xl border border-white/25 bg-deep/65 px-3.5 py-2 text-xs font-semibold text-ivory backdrop-blur-md transition hover:border-brass-light hover:bg-canopy"
        >
          Open Visitor Guide →
        </button>
      </div>
    </div>
  );
}
