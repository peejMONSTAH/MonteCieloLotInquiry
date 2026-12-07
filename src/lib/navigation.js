import { BLOCK_BOUNDS, ROUNDABOUT } from '../constants';
import { describeNiche, nicheOf } from './apartment';

// Walking network traced from the roads and footpaths drawn in CemeteryGrounds, in map units.
// Ends are snapped so that paths meet the roads they visually touch.
export const GATE = { x: 318, y: 18, label: 'Main gate' };

// Approximate scale of the schematic map. Change it once the map is surveyed.
export const METERS_PER_UNIT = 0.5;
const WALK_METERS_PER_MINUTE = 70;

const { x: RX, y: RY, radius: RR } = ROUNDABOUT;
const ringY = 222; // where the east-west road meets the roundabout
const ringDX = Math.sqrt(RR ** 2 - (ringY - RY) ** 2);
const RING = {
  north: [RX, RY - RR], south: [RX, RY + RR], west: [RX - ringDX, ringY], east: [RX + ringDX, ringY],
};

const SEGMENTS = [
  // Roads
  { kind: 'road', name: 'the main avenue', from: [GATE.x, GATE.y], to: RING.north },
  { kind: 'road', name: 'the main avenue', from: RING.south, to: [318, 811] },
  { kind: 'road', name: 'the north road', from: [163, 222], to: RING.west },
  { kind: 'road', name: 'the north road', from: RING.east, to: [600, 222] },
  { kind: 'road', name: 'the east road', from: [600, 222], to: [600, 716] },
  { kind: 'road', name: 'the west road', from: [163, 222], to: [163, 811] },
  { kind: 'road', name: 'the south road', from: [163, 811], to: [472, 811] },
  { kind: 'road', name: 'the cross road', from: [163, 427], to: [600, 427] },
  { kind: 'road', name: 'the inner east road', from: [472, 222], to: [472, 811] },
  { kind: 'road', name: 'the service lane', from: [556, 222], to: [556, 690] },
  // Footpaths
  { kind: 'path', name: 'the footpath', from: [238, 222], to: [238, 811] },
  { kind: 'path', name: 'the footpath', from: [396, 222], to: [396, 811] },
  { kind: 'path', name: 'the footpath', from: [163, 321], to: [472, 321] },
  { kind: 'path', name: 'the footpath', from: [163, 531], to: [472, 531] },
  { kind: 'path', name: 'the footpath', from: [163, 622], to: [472, 622] },
  { kind: 'path', name: 'the footpath', from: [163, 716], to: [472, 716] },
];

const key = ([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`;
const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

function onSegment(point, { from, to }) {
  const [px, py] = point;
  const within = (v, a, b) => v >= Math.min(a, b) - 0.01 && v <= Math.max(a, b) + 0.01;
  if (!within(px, from[0], to[0]) || !within(py, from[1], to[1])) return false;
  const cross = (to[0] - from[0]) * (py - from[1]) - (to[1] - from[1]) * (px - from[0]);
  return Math.abs(cross) < 0.01 * distance(from, to);
}

function intersection(a, b) {
  const [x1, y1] = a.from; const [x2, y2] = a.to;
  const [x3, y3] = b.from; const [x4, y4] = b.to;
  const d = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  if (Math.abs(d) < 1e-9) return null;
  const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / d;
  const point = [x1 + t * (x2 - x1), y1 + t * (y2 - y1)];
  return onSegment(point, a) && onSegment(point, b) ? point : null;
}

function arcPoints(fromAngle, toAngle, steps = 8) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = fromAngle + ((toAngle - fromAngle) * i) / steps;
    return [RX + RR * Math.cos(angle), RY + RR * Math.sin(angle)];
  });
}

function buildGraph() {
  const nodes = new Map();
  const edges = [];
  const addNode = (point) => {
    const id = key(point);
    if (!nodes.has(id)) nodes.set(id, { id, point, edges: [] });
    return nodes.get(id);
  };
  const addEdge = (a, b, segment, points, oneway = false) => {
    const length = points.slice(1).reduce((sum, p, i) => sum + distance(points[i], p), 0);
    const edge = { a: a.id, b: b.id, kind: segment.kind, name: segment.name, points, length, oneway };
    edges.push(edge);
    a.edges.push(edge);
    b.edges.push(edge);
  };

  SEGMENTS.forEach((segment) => {
    const stops = [segment.from, segment.to];
    SEGMENTS.forEach((other) => {
      if (other === segment) return;
      const hit = intersection(segment, other);
      if (hit) stops.push(hit);
    });
    const unique = [...new Map(stops.map((p) => [key(p), p])).values()]
      .sort((p, q) => distance(segment.from, p) - distance(segment.from, q));
    unique.slice(1).forEach((point, i) => {
      addEdge(addNode(unique[i]), addNode(point), segment, [unique[i], point]);
    });
  });

  // The roundabout: four one-way quarter arcs between its exits. Traffic keeps right, so it
  // circulates counterclockwise as seen on the map: north → west → south → east → north.
  // Map y grows downward, so increasing angles run clockwise; each arc is built clockwise, then reversed.
  const angle = ([x, y]) => Math.atan2(y - RY, x - RX);
  const ring = [RING.east, RING.south, RING.west, RING.north];
  ring.forEach((from, i) => {
    const to = ring[(i + 1) % ring.length];
    const start = angle(from);
    let end = angle(to);
    if (end < start) end += Math.PI * 2;
    addEdge(addNode(to), addNode(from), { kind: 'roundabout', name: 'the roundabout' }, arcPoints(start, end).reverse(), true);
  });
  return { nodes, edges };
}

const GRAPH = buildGraph();

function nearestOnNetwork(target) {
  let best = null;
  GRAPH.edges.forEach((edge) => {
    if (edge.kind === 'roundabout') return;
    const [a, b] = edge.points;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((target[0] - a[0]) * dx + (target[1] - a[1]) * dy) / (dx * dx + dy * dy)));
    const point = [a[0] + t * dx, a[1] + t * dy];
    const gap = distance(point, target);
    if (!best || gap < best.gap) best = { edge, point, gap };
  });
  return best;
}

function shortestPath(startId, goalId, extra) {
  const dist = new Map([[startId, 0]]);
  const previous = new Map();
  const queue = new Set([startId]);
  const neighbours = (id) => [...(GRAPH.nodes.get(id)?.edges ?? []), ...(extra.get(id) ?? [])];
  while (queue.size) {
    let current = null;
    queue.forEach((id) => { if (current === null || dist.get(id) < dist.get(current)) current = id; });
    queue.delete(current);
    if (current === goalId) break;
    neighbours(current).forEach((edge) => {
      if (edge.oneway && edge.a !== current) return; // no travelling against the roundabout's flow
      const next = edge.a === current ? edge.b : edge.a;
      const candidate = dist.get(current) + edge.length;
      if (candidate < (dist.get(next) ?? Infinity)) {
        dist.set(next, candidate);
        previous.set(next, edge);
        queue.add(next);
      }
    });
  }
  if (!previous.has(goalId) && startId !== goalId) return null;
  const legs = [];
  for (let id = goalId; id !== startId;) {
    const edge = previous.get(id);
    const forward = edge.b === id;
    legs.unshift({ ...edge, points: forward ? edge.points : [...edge.points].reverse() });
    id = forward ? edge.a : edge.b;
  }
  return legs;
}

const heading = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);

// Relative turn from one heading to another. Map y grows downward, so a positive angle is a right turn.
function turn(from, to) {
  let delta = to - from;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  if (Math.abs(delta) < Math.PI / 8) return 'straight';
  return delta > 0 ? 'right' : 'left';
}

function nearbyBlock([x, y]) {
  let best = null;
  Object.entries(BLOCK_BOUNDS).forEach(([name, { left, top, right, bottom }]) => {
    const gap = Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom));
    if (gap < 16 && (!best || gap < best.gap)) best = { name, gap };
  });
  return best?.name;
}

export const toMeters = (units) => Math.max(5, Math.round((units * METERS_PER_UNIT) / 5) * 5);
export const walkMinutes = (units) => Math.max(1, Math.round((units * METERS_PER_UNIT) / WALK_METERS_PER_MINUTE));

function describe(legs, lot) {
  // Merge consecutive legs that continue in the same direction along the same kind of way.
  const runs = [];
  legs.forEach((leg) => {
    const last = runs.at(-1);
    const dir = heading(leg.points.at(-2), leg.points.at(-1));
    const startDir = heading(leg.points[0], leg.points[1]);
    if (last && last.kind === leg.kind && (leg.kind === 'roundabout' || turn(last.endDir, startDir) === 'straight')) {
      last.points.push(...leg.points.slice(1));
      last.length += leg.length;
      last.arcs += leg.kind === 'roundabout' ? 1 : 0;
      last.endDir = dir;
      last.name = leg.name;
    } else {
      runs.push({ kind: leg.kind, name: leg.name, points: [...leg.points], length: leg.length, startDir, endDir: dir,
        arcs: leg.kind === 'roundabout' ? 1 : 0 });
    }
  });

  const steps = [];
  runs.forEach((run, i) => {
    const previous = runs[i - 1];
    const meters = toMeters(run.length);
    if (run.kind === 'walk') {
      const side = previous ? turn(previous.endDir, run.startDir) : 'straight';
      steps.push({ icon: side === 'straight' ? 'straight' : side, distance: meters,
        text: side === 'straight' ? `Step off the path and walk ahead to Lot ${lot.id}` : `Lot ${lot.id} is on your ${side}. Step off the path and walk to it` });
      return;
    }
    if (run.kind === 'roundabout') {
      // Every quarter arc passes one road, so the arc count is the exit number.
      const next = runs[i + 1];
      const ordinal = ['1st', '2nd', '3rd', '4th'][run.arcs - 1] ?? `${run.arcs}th`;
      steps.push({ icon: 'roundabout', distance: meters,
        text: `At the roundabout, keep right and go around counterclockwise. Take the ${ordinal} exit${next && next.kind !== 'walk' ? ` onto ${next.name}` : ''}` });
      return;
    }
    if (!previous) {
      steps.push({ icon: 'start', distance: meters, text: `Enter through the ${GATE.label} and walk along ${run.name}` });
      return;
    }
    const block = nearbyBlock(run.points[0]);
    const direction = previous.kind === 'roundabout' ? 'straight' : turn(previous.endDir, run.startDir);
    const onto = `${run.kind === 'path' ? 'the footpath' : run.name}${block ? ` beside Block ${block}` : ''}`;
    steps.push({ icon: direction, distance: meters,
      text: previous.kind === 'roundabout' ? `Continue along ${onto}`
        : direction === 'straight' ? `Continue straight onto ${onto}` : `Turn ${direction} onto ${onto}` });
  });
  const niche = nicheOf(lot);
  steps.push({ icon: 'arrive', text: niche
    ? `Arrive at the Block ${lot.section} niche wall. Lot ${lot.id} is on the ${describeNiche(niche).toLowerCase()}`
    : `Arrive at Lot ${lot.id}, Block ${lot.section}, row ${lot.row}` });
  return steps;
}

// Walking route from the main gate to the given lot.
export function routeToLot(lot, centroid) {
  const access = nearestOnNetwork(centroid);
  const start = key([GATE.x, GATE.y]);
  const join = key(access.point);
  const extra = new Map();
  // Splits the nearest edge at the access point, without changing the shared graph.
  if (!GRAPH.nodes.has(join)) {
    const { edge, point } = access;
    const [a, b] = edge.points;
    const halves = [
      { ...edge, a: edge.a, b: join, points: [a, point], length: distance(a, point) },
      { ...edge, a: join, b: edge.b, points: [point, b], length: distance(point, b) },
    ];
    extra.set(join, halves);
    extra.set(edge.a, [halves[0]]);
    extra.set(edge.b, [halves[1]]);
  }
  const legs = shortestPath(start, join, extra);
  if (!legs) return null;
  const walk = { kind: 'walk', name: 'grass', points: [access.point, centroid], length: distance(access.point, centroid) };
  if (walk.length > 0.5) legs.push(walk);
  const points = legs.flatMap((leg, i) => (i ? leg.points.slice(1) : leg.points));
  const length = legs.reduce((sum, leg) => sum + leg.length, 0);
  return {
    points,
    walk: walk.length > 0.5,
    length,
    meters: toMeters(length),
    minutes: walkMinutes(length),
    steps: describe(legs, lot),
  };
}
