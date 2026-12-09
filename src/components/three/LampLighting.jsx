import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getLampPoolTexture, nightState } from './nightRig';

const noRaycast = () => null;

// Every lantern gets a soft glow and a ground pool in two draw calls. A small,
// fixed set of real lights follows the viewer to illuminate nearby stone and trees.
export default function LampLighting({ anchors, lightCount = 4, power = 100, radius = 23, groundY = 0.12,
  poolOpacity = 0.48, haloOpacity = 0.72, haloSize = 2.4 }) {
  const pools = useRef(null);
  const halos = useRef(null);
  const lights = useRef([]);
  const ranked = useMemo(() => anchors.map((position) => ({ position, distance: 0 })), [anchors]);
  const uniforms = useMemo(() => ({ glowMap: { value: getLampPoolTexture() }, opacity: { value: 0 } }), []);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    anchors.forEach(([x, y, z], i) => {
      dummy.position.set(x, groundY, z);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(radius, radius, 1);
      dummy.updateMatrix();
      pools.current.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      halos.current.setMatrixAt(i, dummy.matrix);
    });
    [pools.current, halos.current].forEach((mesh) => {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    });
  }, [anchors, groundY, radius]);

  useFrame(({ camera }) => {
    const glow = nightState.lampGlow;
    pools.current.visible = halos.current.visible = glow > 0.001;
    pools.current.material.opacity = glow * poolOpacity;
    uniforms.opacity.value = glow * haloOpacity;
    if (glow > 0) {
      ranked.forEach((lamp) => {
        const [x, y, z] = lamp.position;
        lamp.distance = (camera.position.x - x) ** 2 + (camera.position.y - y) ** 2 + (camera.position.z - z) ** 2;
      });
      ranked.sort((a, b) => a.distance - b.distance);
    }
    lights.current.forEach((light, i) => {
      if (!light) return;
      light.intensity = glow * power;
      const anchor = ranked[i]?.position;
      if (anchor) light.position.set(anchor[0], anchor[1] - 0.4, anchor[2]);
    });
  });

  return (
    <group>
      <instancedMesh ref={pools} args={[null, null, anchors.length]} raycast={noRaycast}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={getLampPoolTexture()} transparent opacity={0} depthWrite={false}
          blending={THREE.AdditiveBlending} polygonOffset polygonOffsetFactor={-1} />
      </instancedMesh>
      <instancedMesh ref={halos} args={[null, null, anchors.length]} raycast={noRaycast} frustumCulled={false}>
        <planeGeometry args={[haloSize, haloSize]} />
        <shaderMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending} uniforms={uniforms}
          vertexShader={`varying vec2 vUv;
            void main() {
              vUv = uv;
              vec4 center = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
              center.xy += position.xy;
              gl_Position = projectionMatrix * center;
            }`}
          fragmentShader={`uniform sampler2D glowMap; uniform float opacity; varying vec2 vUv;
            void main() {
              vec4 glow = texture2D(glowMap, vUv);
              gl_FragColor = vec4(glow.rgb, glow.a * opacity);
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
            }`} />
      </instancedMesh>
      {Array.from({ length: Math.min(lightCount, anchors.length) }, (_, i) => (
        <pointLight key={i} ref={(light) => { lights.current[i] = light; }} color="#ffd698"
          intensity={0} distance={radius * 1.25} decay={2} />
      ))}
    </group>
  );
}
