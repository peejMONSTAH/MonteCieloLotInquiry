import * as THREE from 'three';

// Shared live Day -> Night animation state, updated smoothly inside DayNight's useFrame
// so 3D lamps, ground pools, and gate spotlights animate at 60fps with zero React re-renders.
export const nightState = {
  target: 0, // 0 = day, 1 = night
  raw: 0, // linear 0..1 progress
  value: 0, // smoothstepped 0..1
  lampGlow: 0, // staggered park lamp intensity 0..1
  spotGlow: 0, // staggered gate spotlight intensity 0..1
};

let poolTextureCache = null;

// Soft radial warm golden pool texture for instanced lamp ground glow.
export function getLampPoolTexture() {
  if (poolTextureCache) return poolTextureCache;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255, 224, 150, 0.95)');
  g.addColorStop(0.32, 'rgba(255, 200, 110, 0.45)');
  g.addColorStop(0.7, 'rgba(240, 165, 75, 0.12)');
  g.addColorStop(1, 'rgba(240, 165, 75, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  poolTextureCache = tex;
  return tex;
}
