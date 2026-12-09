import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ENGRAVING_LIMIT, engravingNames, nearbyEngravings } from '../../lib/engraving';
import { isApartment } from '../../lib/apartment';
import { gravePlate, lotFootprint, nichePlacement, slabHeight } from './world';

const COLS = 8;
const ROWS = ENGRAVING_LIMIT / COLS;
const TILE_W = 256;
const TILE_H = 192;
const noRaycast = () => null;

function makeAtlas() {
  const color = document.createElement('canvas');
  const height = document.createElement('canvas');
  [color, height].forEach((canvas) => { canvas.width = COLS * TILE_W; canvas.height = ROWS * TILE_H; });
  const map = new THREE.CanvasTexture(color);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(height);
  return { color, height, map, bumpMap };
}

function paintInscription(atlas, record, slot) {
  const x = slot % COLS * TILE_W;
  const y = Math.floor(slot / COLS) * TILE_H;
  const niche = record.niche;
  const aspect = niche ? record.placement.width * 0.88 / (record.placement.height * 0.78)
    : record.plate.width / record.plate.depth;
  const textScale = TILE_W / TILE_H / aspect;
  [atlas.color, atlas.height].forEach((canvas, layer) => {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(x, y, TILE_W, TILE_H);
    if (layer) { ctx.fillStyle = '#808080'; ctx.fillRect(x, y, TILE_W, TILE_H); }
    ctx.save();
    ctx.beginPath(); ctx.rect(x + 5, y + 5, TILE_W - 10, TILE_H - 10); ctx.clip();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const text = (value, lineY, size, weight = 500) => {
      ctx.save(); ctx.translate(x + TILE_W / 2, y + lineY); ctx.scale(textScale, 1);
      ctx.font = `${weight} ${size}px "Newsreader Variable", Georgia, serif`;
      if (!layer) {
        ctx.fillStyle = 'rgba(250,248,238,0.55)';
        ctx.fillText(value, 0.5, 0.8, (TILE_W - 30) / textScale);
      }
      ctx.fillStyle = layer ? '#ffffff' : '#253027';
      ctx.fillText(value, 0, 0, (TILE_W - 30) / textScale);
      ctx.restore();
    };
    text('In memory', niche ? 43 : 28, 12);
    const spacing = 27;
    const middle = 101;
    record.names.forEach((name, i) => text(name, middle + (i - (record.names.length - 1) / 2) * spacing,
      niche ? 27 : 18, 600));
    text(record.id, niche ? 157 : 172, 11);
    ctx.strokeStyle = layer ? '#bfbfbf' : 'rgba(66,76,63,0.55)';
    ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.roundRect(x + 10, y + 9, TILE_W - 20, TILE_H - 18, 4); ctx.stroke();
    ctx.restore();
  });
}

function letteringGeometry() {
  const geometry = new THREE.PlaneGeometry(1, 1);
  geometry.setAttribute('engravingUv', new THREE.InstancedBufferAttribute(new Float32Array(ENGRAVING_LIMIT * 4), 4));
  return geometry;
}

function setLettering(mesh, placements, dummy) {
  const uv = mesh.geometry.getAttribute('engravingUv');
  placements.forEach(({ record, slot, position, rotation, size }, i) => {
    dummy.position.set(...position); dummy.rotation.set(...rotation); dummy.scale.set(size[0], size[1], 1);
    dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
    uv.setXYZW(i, slot % COLS / COLS, 1 - (Math.floor(slot / COLS) + 1) / ROWS, 1 / COLS, 1 / ROWS);
  });
  mesh.count = placements.length;
  mesh.visible = placements.length > 0;
  mesh.userData.lotIds = placements.map(({ record }) => record.id);
  mesh.instanceMatrix.needsUpdate = true; uv.needsUpdate = true;
  mesh.computeBoundingSphere();
}

// One small atlas serves nearby graves; the stone bases remain on every occupied
// ground lot. Names are drawn on physical surfaces with a recessed bump map.
export default function GraveEngravings({ lots, view }) {
  const gl = useThree((state) => state.gl);
  const bases = useRef(null);
  const tops = useRef(null);
  const heads = useRef(null);
  const niches = useRef(null);
  const [fontsReady, setFontsReady] = useState(false);
  const records = useMemo(() => lots.flatMap((lot) => {
    const names = engravingNames(lot);
    if (!names.length) return [];
    const niche = isApartment(lot.section);
    const placement = niche ? nichePlacement(lot) : null;
    const plate = niche ? null : gravePlate(lot);
    return [{ id: lot.id, lot, names, niche, placement, plate,
      position: niche ? [placement.x, placement.y, placement.z] : [plate.x, 0.6, plate.z] }];
  }), [lots]);
  const ground = useMemo(() => records.filter((record) => !record.niche), [records]);
  const atlas = useMemo(makeAtlas, []);
  const geometries = useMemo(() => [letteringGeometry(), letteringGeometry(), letteringGeometry()], []);
  const material = useMemo(() => {
    const result = new THREE.MeshStandardMaterial({ map: atlas.map, bumpMap: atlas.bumpMap, bumpScale: -0.045,
      roughness: 0.95, metalness: 0, transparent: true, alphaTest: 0.035, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2 });
    result.onBeforeCompile = (shader) => {
      shader.vertexShader = `attribute vec4 engravingUv;\n${shader.vertexShader}`.replace('#include <uv_vertex>', `
        #include <uv_vertex>
        vMapUv = uv * engravingUv.zw + engravingUv.xy;
        vBumpMapUv = uv * engravingUv.zw + engravingUv.xy;
      `);
    };
    result.customProgramCacheKey = () => 'monte-cielo-engraving-atlas-v1';
    return result;
  }, [atlas]);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const last = useRef({ key: null, selected: null, hovered: null, elapsed: 1, camera: new THREE.Vector3(Infinity, Infinity, Infinity) });

  useEffect(() => {
    let active = true;
    const ready = document.fonts?.load('600 18px "Newsreader Variable"') ?? Promise.resolve();
    ready.catch(() => {}).then(() => { if (active) setFontsReady(true); });
    atlas.map.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    return () => { active = false; };
  }, [atlas, gl]);
  useEffect(() => () => {
    atlas.map.dispose(); atlas.bumpMap.dispose(); material.dispose();
    geometries.forEach((geometry) => geometry.dispose());
  }, [atlas, material, geometries]);

  useLayoutEffect(() => {
    [tops, heads, niches].forEach(({ current: mesh }) => { mesh.count = 0; mesh.visible = false; });
  }, []);
  useLayoutEffect(() => { last.current.key = null; }, [records]);
  useLayoutEffect(() => {
    ground.forEach(({ lot, plate }, i) => {
      const height = slabHeight(lot.id === view.selectedId, lot.id === view.hoverLotId);
      dummy.position.set(plate.x, height + 0.0375, plate.z);
      dummy.rotation.set(0, 0, 0); dummy.scale.set(plate.width, 0.075, plate.depth); dummy.updateMatrix();
      bases.current.setMatrixAt(i, dummy.matrix);
    });
    bases.current.instanceMatrix.needsUpdate = true;
    bases.current.computeBoundingSphere();
  }, [ground, view.selectedId, view.hoverLotId, dummy]);

  useFrame(({ camera }, delta) => {
    if (!fontsReady) return;
    const state = last.current;
    state.elapsed += delta;
    const changed = state.selected !== view.selectedId || state.hovered !== view.hoverLotId;
    if (!changed && state.elapsed < 0.18) return;
    state.elapsed = 0;
    if (!changed && state.key !== null && camera.position.distanceToSquared(state.camera) < 0.25) return;
    const chosen = nearbyEngravings(records, camera.position.toArray(), view.selectedId, view.hoverLotId);
    const key = chosen.map((record) => record.id).join('|');
    if (key !== state.key) {
      chosen.forEach((record, slot) => paintInscription(atlas, record, slot));
      atlas.map.needsUpdate = true; atlas.bumpMap.needsUpdate = true;
      atlas.map.userData.inscriptions = chosen.map(({ id, names }, slot) => ({ id, names, slot }));
    }
    const topItems = [], headItems = [], nicheItems = [];
    chosen.forEach((record, slot) => {
      const selected = record.id === view.selectedId, hovered = record.id === view.hoverLotId;
      if (record.niche) {
        const { x, y, z, side, width, height } = record.placement;
        const out = selected ? 0.9 : hovered ? 0.45 : 0;
        nicheItems.push({ record, slot, position: [x + side * (out + (0.5 + out) / 2 + 0.018), y, z],
          rotation: [0, side * Math.PI / 2, 0], size: [width * 0.88, height * 0.78] });
      } else {
        const { plate, lot } = record;
        const elevation = slabHeight(selected, hovered);
        topItems.push({ record, slot, position: [plate.x, elevation + 0.084, plate.z], rotation: [-Math.PI / 2, 0, 0], size: [plate.width * 0.96, plate.depth * 0.94] });
        const { x, z, width, depth } = lotFootprint(lot);
        let hash = 0; for (const char of lot.id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
        const turn = ((hash % 11) - 5) * 0.008;
        const height = 1.2 + lot.interments * 0.12;
        headItems.push({ record, slot, position: [x + Math.sin(turn) * 0.24, elevation + height / 2, z - depth / 2 + 1.2 + Math.cos(turn) * 0.24],
          rotation: [0, turn, 0], size: [Math.min(2.6, width * 0.45) * 0.76, height * 0.74] });
      }
    });
    setLettering(tops.current, topItems, dummy); setLettering(heads.current, headItems, dummy); setLettering(niches.current, nicheItems, dummy);
    state.key = key; state.selected = view.selectedId; state.hovered = view.hoverLotId; state.camera.copy(camera.position);
  });

  return <group name="grave-engravings">
    <instancedMesh ref={bases} name="grave-memorial-plates" args={[null, null, ground.length]} receiveShadow raycast={noRaycast}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#c6c3b5" roughness={0.92} />
    </instancedMesh>
    <instancedMesh ref={tops} name="grave-engraved-names" args={[geometries[0], material, ENGRAVING_LIMIT]} raycast={noRaycast} />
    <instancedMesh ref={heads} name="headstone-engraved-names" args={[geometries[1], material, ENGRAVING_LIMIT]} raycast={noRaycast} />
    <instancedMesh ref={niches} name="niche-engraved-names" args={[geometries[2], material, ENGRAVING_LIMIT]} raycast={noRaycast} />
  </group>;
}
