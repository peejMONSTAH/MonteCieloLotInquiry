import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { isApartment } from '../../lib/apartment';
import { layoutBlockLabels } from '../../lib/mapLabels';
import { toWorld, wallFrame } from './world';

export default function BlockLabels({ frames, block, hovered, onSelect, muted, routeActive, street }) {
  const buttons = useRef(new Map());
  const interaction = useRef(null);
  const visible = useRef(new Set());
  const elapsed = useRef(1);
  const sizes = useRef(new Map());
  const forward = useMemo(() => new THREE.Vector3(), []);
  const projected = useMemo(() => new THREE.Vector3(), []);
  const lastWorld = useMemo(() => new THREE.Matrix4(), []);
  const lastProjection = useMemo(() => new THREE.Matrix4(), []);
  const anchors = useMemo(() => Object.entries(frames).map(([name, frame]) => {
    const [x, z] = toWorld((frame.left + frame.right) / 2,
      name === block ? frame.top + 6 : (frame.top + frame.bottom) / 2);
    return { name, position: new THREE.Vector3(x, isApartment(name) ? wallFrame(name).height + 4 : 3, z) };
  }), [frames, block]);

  useFrame(({ camera, gl, size }, delta) => {
    elapsed.current += delta;
    // Drei positions its HTML during the frame. Check collisions afterwards so
    // camera jumps and panel transitions use the positions actually on screen.
    queueMicrotask(() => {
      camera.getWorldDirection(forward);
      const moving = !camera.matrixWorld.equals(lastWorld) || !camera.projectionMatrix.equals(lastProjection);
      const measure = elapsed.current >= 0.08;
      if (!moving && !measure) return;
      lastWorld.copy(camera.matrixWorld);
      lastProjection.copy(camera.projectionMatrix);
      if (measure) {
        elapsed.current = 0;
        buttons.current.forEach((button, name) => sizes.current.set(name, {
          width: button.offsetWidth || 36, height: button.offsetHeight || 32,
        }));
      }
      const tilt = -forward.y;
      const overview = camera.position.y > 170 && tilt > 0.48;
      const range = THREE.MathUtils.clamp(camera.position.y * 2.8, 110, 300);
      const canvas = gl.domElement.getBoundingClientRect();
      const exclusions = [...document.querySelectorAll('[data-map-overlay], [data-map-panel], aside[aria-label="Lot details"]')]
        .filter((element) => element.getClientRects().length)
        .map((element) => {
          const rect = element.getBoundingClientRect();
          return { left: rect.left - canvas.left, right: rect.right - canvas.left,
            top: rect.top - canvas.top, bottom: rect.bottom - canvas.top };
        });
      const candidates = [];
      anchors.forEach(({ name, position }) => {
        const button = buttons.current.get(name);
        if (!button || street) return;
        const focused = document.activeElement === button;
        const revealed = hovered === name || interaction.current === name || focused;
        const selected = name === block && !muted;
        const nearby = overview || (tilt > 0.38 && camera.position.distanceTo(position) < range);
        if (!revealed && !selected && (muted || routeActive || !nearby)) return;
        projected.copy(position).project(camera);
        if (projected.z < -1 || projected.z > 1) return;
        const rect = button.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        candidates.push({ name, x: (rect.left + rect.right) / 2 - canvas.left, y: (rect.top + rect.bottom) / 2 - canvas.top,
          ...(sizes.current.get(name) ?? { width: 36, height: 32 }),
          priority: focused ? -4 : revealed ? -3 : selected ? -2 : visible.current.has(name) ? 0 : 1 });
      });
      visible.current = layoutBlockLabels(candidates, { width: size.width, height: size.height, exclusions,
        limit: overview ? 28 : size.width < 640 ? 4 : 6 });
      buttons.current.forEach((button, name) => {
        const show = visible.current.has(name);
        if (button.dataset.visible === String(show)) return;
        button.dataset.visible = String(show);
        button.tabIndex = show ? 0 : -1;
        button.setAttribute('aria-hidden', String(!show));
      });
    });
  });

  return anchors.map(({ name, position }) => <Html key={name} position={position} center zIndexRange={[8, 1]} style={{ pointerEvents: 'none' }}>
    <button ref={(element) => { if (element) buttons.current.set(name, element); else buttons.current.delete(name); }}
      type="button" aria-label={`Block ${name}`} aria-hidden="true" tabIndex={-1} data-block-label={name}
      data-visible="false" data-selected={name === block} className="map-block-label" onClick={() => onSelect(name)}
      onPointerEnter={() => { interaction.current = name; }} onPointerLeave={() => { interaction.current = null; }}
      onFocus={() => { interaction.current = name; }} onBlur={() => { interaction.current = null; }}>
      {name}
    </button>
  </Html>);
}
