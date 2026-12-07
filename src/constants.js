export const MAP = { width: 623, height: 820, image: null };
export const GROUND_COLORS = {
  background: '#e1e9e9',
  turf: '#e9ecdf',
  verge: '#cedbc6',
  soil: '#d9ccb1',
  roof: '#ede5d6',
  road: '#c5cecb',
  roadEdge: '#a5b4b0',
  tree: '#7ea18a',
  treeShade: '#648671',
  label: '#1b3e49',
};
export const ROUNDABOUT = { x: 318, y: 220, radius: 27, edgeWidth: 15, lotClearance: 2 };
export const BLOCK_BOUNDS = {
  A1: { left: 173, top: 233, right: 234, bottom: 317 },
  A2: { left: 242, top: 233, right: 305, bottom: 317 },
  B1: { left: 330, top: 233, right: 392, bottom: 317 },
  B2: { left: 400, top: 233, right: 463, bottom: 317 },
  C1: { left: 173, top: 326, right: 234, bottom: 416 },
  C2: { left: 242, top: 326, right: 305, bottom: 416 },
  D1: { left: 330, top: 326, right: 392, bottom: 416 },
  D2: { left: 400, top: 326, right: 463, bottom: 416 },
  E1: { left: 173, top: 439, right: 234, bottom: 526 },
  E2: { left: 242, top: 439, right: 305, bottom: 526 },
  F1: { left: 330, top: 439, right: 392, bottom: 526 },
  F2: { left: 400, top: 439, right: 463, bottom: 526 },
  G1: { left: 173, top: 535, right: 234, bottom: 619 },
  G2: { left: 242, top: 535, right: 305, bottom: 619 },
  H1: { left: 330, top: 535, right: 392, bottom: 619 },
  H2: { left: 400, top: 535, right: 463, bottom: 619 },
  I1: { left: 173, top: 625, right: 234, bottom: 711 },
  I2: { left: 242, top: 625, right: 305, bottom: 711 },
  J1: { left: 330, top: 625, right: 392, bottom: 711 },
  J2: { left: 400, top: 625, right: 463, bottom: 711 },
  K1: { left: 173, top: 721, right: 234, bottom: 805 },
  K2: { left: 242, top: 721, right: 305, bottom: 805 },
  L1: { left: 330, top: 721, right: 392, bottom: 805 },
  L2: { left: 400, top: 721, right: 463, bottom: 805 },
  M: { left: 482, top: 231, right: 542, bottom: 415 },
  N: { left: 567, top: 231, right: 594, bottom: 415 },
  O: { left: 482, top: 439, right: 542, bottom: 804 },
  P: { left: 567, top: 439, right: 594, bottom: 713 },
};
export const STATUS = {
  candidate: { label: 'Candidate', color: '#9ec6d8', text: '#185978', symbol: '?' },
  available: { label: 'Available', color: '#87bfa7', text: '#156146', symbol: '+' },
  partial: { label: 'Partially occupied', short: 'Partial', color: '#c3b1dc', text: '#5e4391', symbol: '◐' },
  occupied: { label: 'Occupied', color: '#dba49b', text: '#a13329', symbol: '×' },
  reserved: { label: 'Reserved', color: '#e3c681', text: '#805600', symbol: '–' },
};
// Interments an in-ground lot holds. Niche walls hold fewer (see APARTMENT_BLOCKS).
export const MAX_INTERMENTS = 4;

export const capacityOf = (section) => APARTMENT_BLOCKS[section]?.capacity ?? MAX_INTERMENTS;

// Interment counts each status allows for a lot of the given capacity. A lot with remaining space
// is partial and a full lot is occupied, so a single-capacity niche is never partial.
export function intermentRange(status, capacity) {
  if (status === 'partial') return [1, capacity - 1];
  if (status === 'occupied') return [capacity, capacity];
  return [0, 0];
}

export const TYPES = ['single', 'double', 'family'];

// Apartment-type blocks: two-sided niche walls. Plan rows become wall columns (north to south);
// plan positions 1–4 are the west face and 5–8 the east face, each from level 1 (ground) upward.
// Each niche holds one interment.
export const APARTMENT_BLOCKS = {
  N: { levels: 4, columns: 12, capacity: 1 },
  P: { levels: 4, columns: 12, capacity: 1 },
};
export const WALL_FACES = ['West face', 'East face'];
