import { APARTMENT_BLOCKS, BLOCK_BOUNDS, MAP } from '../../constants';
import { nicheOf } from '../../lib/apartment';
import { bounds } from '../../lib/geometry';

// The 3D world uses map units, centred on the map, with Y up: map x becomes world x and map y
// (pointing south) becomes world z. North is therefore -z, away from the default camera.
export const toWorld = (x, y) => [x - MAP.width / 2, y - MAP.height / 2];

export const SLAB_HEIGHT = 0.5;
export const slabHeight = (selected, hovered) => SLAB_HEIGHT * (selected ? 2.4 : hovered ? 1.7 : 1);

export function gravePlate(lot) {
  const footprint = lotFootprint(lot);
  const depth = Math.max(0.6, Math.min(4.5, footprint.depth - 2.2));
  return { x: footprint.x, z: footprint.north + 1.65 + depth / 2,
    width: Math.max(0.8, footprint.width - 1.15), depth };
}

// Niche walls: a plinth, `levels` rows of niches on both long faces and a roof slab.
export const WALL = { thickness: 6, plinth: 1.2, level: 3.6, niche: 2.9, roof: 0.8, overhang: 1.6 };

export function wallFrame(section) {
  const { left, right, top, bottom } = BLOCK_BOUNDS[section];
  const { levels, columns } = APARTMENT_BLOCKS[section];
  const [x, north] = toWorld((left + right) / 2, top + 2);
  const [, south] = toWorld(0, bottom - 2);
  const span = (south - north) / columns;
  return {
    x, north, south, span, levels, columns,
    length: south - north,
    height: WALL.plinth + levels * WALL.level + 0.3,
    nicheWidth: Math.min(span - 1.6, 7.5),
  };
}

// Where a niche sits on its wall: the centre of its door, the outward direction of its face and its size.
export function nichePlacement(lot) {
  const niche = nicheOf(lot);
  const frame = wallFrame(lot.section);
  const side = niche.face === 0 ? -1 : 1; // west face looks to -x
  return {
    niche,
    side,
    x: frame.x + side * (WALL.thickness / 2 + 0.15),
    y: WALL.plinth + (niche.level - 0.5) * WALL.level,
    z: frame.north + (niche.column - 0.5) * frame.span,
    width: frame.nicheWidth,
    height: WALL.niche,
  };
}

export function lotFootprint(lot) {
  const box = bounds(lot.points);
  const [x, z] = toWorld((box.left + box.right) / 2, (box.top + box.bottom) / 2);
  return { x, z, width: box.right - box.left, depth: box.bottom - box.top, north: box.top - MAP.height / 2 };
}
