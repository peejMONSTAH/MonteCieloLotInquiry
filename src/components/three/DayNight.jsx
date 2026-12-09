import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SKY } from './realism';
import { getLampPoolTexture, nightState } from './nightRig';

const smooth = (t) => t * t * (3 - 2 * t);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const band = (t, a, b) => smooth(clamp01((t - a) / (b - a)));

const DAY_ZENITH = new THREE.Color(SKY.zenith);
const DAY_HORIZON = new THREE.Color(SKY.horizon);
const SUNSET_ZENITH = new THREE.Color('#3a4874');
const SUNSET_HORIZON = new THREE.Color('#f08d58');
const TWILIGHT_ZENITH = new THREE.Color('#142040');
const TWILIGHT_HORIZON = new THREE.Color('#4a3c63');
const NIGHT_ZENITH = new THREE.Color('#060e1c');
const NIGHT_HORIZON = new THREE.Color('#122238');

const DAY_HEMI_SKY = new THREE.Color('#e2efff');
const DAY_HEMI_GND = new THREE.Color('#7e8c66');
const NIGHT_HEMI_SKY = new THREE.Color('#27406b');
const NIGHT_HEMI_GND = new THREE.Color('#111d1a');

const DAY_SUN = new THREE.Color('#fff1db');
const SUNSET_SUN = new THREE.Color('#ff8844');
const NIGHT_MOON = new THREE.Color('#a7c4f2');

function createMoonTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size * 0.42, size * 0.38, 12, size / 2, size / 2, size / 2);
  g.addColorStop(0, '#fffdf5');
  g.addColorStop(0.75, '#ebe6d8');
  g.addColorStop(1, '#cfc8b8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Subtle maria craters so the moon feels unmistakable in the night sky
  const craters = [
    [0.36, 0.36, 0.14, 0.14],
    [0.58, 0.3, 0.1, 0.1],
    [0.64, 0.56, 0.16, 0.12],
    [0.42, 0.66, 0.11, 0.09],
    [0.28, 0.54, 0.08, 0.11],
  ];
  craters.forEach(([cx, cy, rx, a]) => {
    ctx.fillStyle = `rgba(145, 140, 128, ${a})`;
    ctx.beginPath();
    ctx.arc(cx * size, cy * size, rx * size, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const skyShader = {
  uniforms: {
    zenith: { value: new THREE.Color(SKY.zenith) },
    horizon: { value: new THREE.Color(SKY.horizon) },
    sunDir: { value: new THREE.Vector3(-0.6, 0.6, 0.4).normalize() },
    sunsetGlow: { value: 0 },
    night: { value: 0 },
  },
  vertexShader: 'varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform vec3 zenith;
    uniform vec3 horizon;
    uniform vec3 sunDir;
    uniform float sunsetGlow;
    uniform float night;
    varying vec3 vDir;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                 mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0)), f.x), f.y);
    }
    void main() {
      vec3 dir = normalize(vDir);
      float h = clamp(dir.y, 0.0, 1.0);
      vec3 col = mix(horizon, zenith, pow(h, 0.55));
      float sunMatch = max(dot(dir, normalize(sunDir)), 0.0);
      col += vec3(1.0, 0.48, 0.18) * pow(sunMatch, 5.0) * sunsetGlow * (1.0 - smoothstep(0.0, 0.45, h));
      vec2 p = dir.xz / max(dir.y + 0.12, 0.12) * 2.3;
      float cloud = noise(p) * 0.57 + noise(p * 2.1) * 0.28 + noise(p * 4.3) * 0.15;
      float wisps = smoothstep(0.52, 0.76, cloud) * smoothstep(0.01, 0.18, h);
      col = mix(col, mix(vec3(0.98, 0.96, 0.91), horizon, 0.2), wisps * (1.0 - night) * 0.62);
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
};

function createStarsGeometry(count = 550) {
  const positions = new Float32Array(count * 3);
  let seed = 42;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < count; i += 1) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(0.14 + rand() * 0.86); // keep stars above the horizon
    const r = 4600;
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return geo;
}

export default function DayNight({ night }) {
  const { scene } = useThree();
  const hemi = useRef(null);
  const keyLight = useRef(null);
  const sunMesh = useRef(null);
  const moonGroup = useRef(null);
  const starsMat = useRef(null);
  const heavens = useRef(null);
  const reducedMotion = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)'), []);
  const skyMat = useMemo(() => new THREE.ShaderMaterial({
    ...skyShader,
    uniforms: THREE.UniformsUtils.clone(skyShader.uniforms),
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  }), []);
  const moonTex = useMemo(createMoonTexture, []);
  const starsGeo = useMemo(() => createStarsGeometry(550), []);

  useEffect(() => {
    nightState.target = night ? 1 : 0;
  }, [night]);

  useEffect(() => () => {
    skyMat.dispose();
    moonTex.dispose();
    starsGeo.dispose();
    nightState.target = 0;
    nightState.raw = 0;
    nightState.value = 0;
    nightState.lampGlow = 0;
    nightState.spotGlow = 0;
  }, [skyMat, moonTex, starsGeo]);

  const tmpZenith = useMemo(() => new THREE.Color(), []);
  const tmpHorizon = useMemo(() => new THREE.Color(), []);
  const tmpLight = useMemo(() => new THREE.Color(), []);
  const tmpSunDir = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock, camera }, delta) => {
    heavens.current.position.copy(camera.position);
    const reduced = reducedMotion.matches;
    const speed = 0.42;
    const diff = nightState.target - nightState.raw;
    if (reduced) {
      nightState.raw = nightState.target;
    } else if (Math.abs(diff) > 0.0005) {
      const step = Math.sign(diff) * Math.min(Math.abs(diff), delta * speed);
      nightState.raw = clamp01(nightState.raw + step);
    } else {
      nightState.raw = nightState.target;
    }

    const t = nightState.raw;
    nightState.value = smooth(t);
    // Sign lighting comes on at dusk, followed by the path lanterns.
    nightState.spotGlow = band(t, 0.42, 0.72);
    nightState.lampGlow = band(t, 0.52, 0.85);

    // 1. Multi-stage sky palette: Day -> Sunset -> Twilight -> Night
    if (t < 0.38) {
      const k = smooth(t / 0.38);
      tmpZenith.copy(DAY_ZENITH).lerp(SUNSET_ZENITH, k);
      tmpHorizon.copy(DAY_HORIZON).lerp(SUNSET_HORIZON, k);
    } else if (t < 0.68) {
      const k = smooth((t - 0.38) / 0.3);
      tmpZenith.copy(SUNSET_ZENITH).lerp(TWILIGHT_ZENITH, k);
      tmpHorizon.copy(SUNSET_HORIZON).lerp(TWILIGHT_HORIZON, k);
    } else {
      const k = smooth((t - 0.68) / 0.32);
      tmpZenith.copy(TWILIGHT_ZENITH).lerp(NIGHT_ZENITH, k);
      tmpHorizon.copy(TWILIGHT_HORIZON).lerp(NIGHT_HORIZON, k);
    }
    skyMat.uniforms.zenith.value.copy(tmpZenith);
    skyMat.uniforms.horizon.value.copy(tmpHorizon);
    skyMat.uniforms.sunsetGlow.value = Math.sin(clamp01(t / 0.72) * Math.PI) * 0.9;
    skyMat.uniforms.night.value = nightState.value;

    if (scene.background?.isColor) scene.background.copy(tmpHorizon);
    if (scene.fog?.color) scene.fog.color.copy(tmpHorizon);

    // 2. Setting Sun & Rising Moon arc
    const sunProgress = clamp01(t / 0.62);
    const sunElev = THREE.MathUtils.lerp(0.13, -0.14, smooth(sunProgress));
    const sunAz = THREE.MathUtils.lerp(-0.12, -1.65, smooth(sunProgress));
    const sunR = 3200;
    const sx = Math.cos(sunElev) * Math.sin(sunAz) * sunR;
    const sy = Math.sin(sunElev) * sunR;
    const sz = Math.cos(sunElev) * Math.cos(sunAz) * sunR;
    tmpSunDir.set(sx, sy, sz).normalize();
    skyMat.uniforms.sunDir.value.copy(tmpSunDir);

    if (sunMesh.current) {
      sunMesh.current.position.set(sx, sy, sz);
      sunMesh.current.visible = sy > -220;
      const sunScale = 1 + Math.sin(sunProgress * Math.PI) * 0.35; // warm horizon magnification
      sunMesh.current.scale.setScalar(sunScale);
      sunMesh.current.material.color.copy(DAY_SUN).lerp(SUNSET_SUN, band(t, 0.15, 0.5));
      sunMesh.current.material.opacity = clamp01(1 - band(t, 0.46, 0.62));
    }

    // A steady moonrise keeps the transition calm.
    const moonRaw = clamp01((t - 0.44) / 0.56);
    const moonElev = THREE.MathUtils.lerp(-0.18, 0.12, smooth(moonRaw));
    const moonAz = THREE.MathUtils.lerp(1.45, 0.08, smooth(moonRaw));
    const moonR = 2900;
    const mx = Math.cos(moonElev) * Math.sin(moonAz) * moonR;
    const my = Math.sin(moonElev) * moonR;
    const mz = Math.cos(moonElev) * Math.cos(moonAz) * moonR;

    if (moonGroup.current) {
      moonGroup.current.position.set(mx, my, mz);
      moonGroup.current.visible = moonRaw > 0.02;
      moonGroup.current.lookAt(camera.position);
      const pop = 0.75 + 0.25 * smooth(moonRaw);
      moonGroup.current.scale.setScalar(pop);
    }

    // 3. Stars gently twinkle at night
    if (starsMat.current) {
      const starBase = band(t, 0.55, 0.92);
      starsMat.current.opacity = starBase * (reduced ? 0.9 : 0.9 + 0.1 * Math.sin(clock.elapsedTime * 0.5));
    }

    // 4. Directional & hemisphere lighting shift from sun to moonlight
    if (hemi.current) {
      hemi.current.color.copy(DAY_HEMI_SKY).lerp(NIGHT_HEMI_SKY, nightState.value);
      hemi.current.groundColor.copy(DAY_HEMI_GND).lerp(NIGHT_HEMI_GND, nightState.value);
      hemi.current.intensity = THREE.MathUtils.lerp(1.6, 0.42, nightState.value);
    }
    if (keyLight.current) {
      if (t < 0.55) {
        const k = smooth(t / 0.55);
        keyLight.current.position.set(
          THREE.MathUtils.lerp(-330, -480, k),
          THREE.MathUtils.lerp(330, 120, k),
          THREE.MathUtils.lerp(260, -80, k),
        );
        keyLight.current.color.copy(DAY_SUN).lerp(SUNSET_SUN, band(t, 0.12, 0.45));
        keyLight.current.intensity = THREE.MathUtils.lerp(1.85, 0.25, k);
      } else {
        const k = smooth((t - 0.55) / 0.45);
        keyLight.current.position.set(
          THREE.MathUtils.lerp(420, 280, k),
          THREE.MathUtils.lerp(180, 340, k),
          THREE.MathUtils.lerp(-180, 220, k),
        );
        keyLight.current.color.copy(tmpLight.copy(TWILIGHT_HORIZON).lerp(NIGHT_MOON, k));
        keyLight.current.intensity = THREE.MathUtils.lerp(0.25, 0.58, k);
      }
    }
  }, -1);

  return (
    <>
      <group ref={heavens}>
        <mesh material={skyMat} renderOrder={-2} raycast={() => null} frustumCulled={false}>
          <sphereGeometry args={[5200, 32, 20]} />
        </mesh>

        <points geometry={starsGeo} renderOrder={-1} raycast={() => null} frustumCulled={false}>
          <pointsMaterial ref={starsMat} color="#eef5ff" size={14} sizeAttenuation transparent opacity={0} depthWrite={false} fog={false} />
        </points>

        {/* Setting Sun */}
        <mesh ref={sunMesh} raycast={() => null} frustumCulled={false}>
          <sphereGeometry args={[85, 24, 16]} />
          <meshBasicMaterial color="#fff1db" transparent opacity={1} fog={false} />
        </mesh>

        {/* Rising Moon + soft halo */}
        <group ref={moonGroup} visible={false}>
          <mesh raycast={() => null} frustumCulled={false}>
            <circleGeometry args={[100, 36]} />
            <meshBasicMaterial map={moonTex} fog={false} />
          </mesh>
          <mesh position={[0, 0, -8]} raycast={() => null} frustumCulled={false}>
            <planeGeometry args={[480, 480]} />
            <meshBasicMaterial map={getLampPoolTexture()} color="#b7d2ff" transparent opacity={0.12} depthWrite={false} fog={false} blending={THREE.AdditiveBlending} />
          </mesh>
        </group>
      </group>

      <hemisphereLight ref={hemi} args={['#e2efff', '#7e8c66', 1.6]} />
      <directionalLight
        ref={keyLight}
        position={[-330, 330, 260]}
        intensity={1.85}
        color="#fff1db"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.6}
        shadow-camera-left={-460}
        shadow-camera-right={460}
        shadow-camera-top={460}
        shadow-camera-bottom={-460}
        shadow-camera-near={50}
        shadow-camera-far={1400}
      />
    </>
  );
}
