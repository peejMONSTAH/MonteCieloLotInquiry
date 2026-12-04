import { BLOCK_BOUNDS } from '../constants';

export function bounds(points) {
  const x = points.map(([x]) => x);
  const y = points.map(([, y]) => y);
  return { left: Math.min(...x), right: Math.max(...x), top: Math.min(...y), bottom: Math.max(...y) };
}

export function signedArea(points) {
  return points.reduce((sum, [x, y], i) => {
    const [nextX, nextY] = points[(i + 1) % points.length];
    return sum + x * nextY - nextX * y;
  }, 0) / 2;
}

export function centroid(points) {
  let x = 0;
  let y = 0;
  points.forEach(([px, py], i) => {
    const [nextX, nextY] = points[(i + 1) % points.length];
    const cross = px * nextY - nextX * py;
    x += (px + nextX) * cross;
    y += (py + nextY) * cross;
  });
  const area = signedArea(points);
  return [x / (6 * area), y / (6 * area)];
}

export function toImagePoint(svg, clientX, clientY) {
  const matrix = svg.getScreenCTM();
  if (!matrix) return null;
  const { x, y } = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
  return [x, y];
}

export const svgPoints = (points) => points.map((point) => point.join(',')).join(' ');

export function getBlockFrame(name, extent) {
  const frame = Object.hasOwn(BLOCK_BOUNDS, name) ? BLOCK_BOUNDS[name] : extent;
  return {
    left: Math.min(frame.left, extent.left), right: Math.max(frame.right, extent.right),
    top: Math.min(frame.top, extent.top), bottom: Math.max(frame.bottom, extent.bottom),
  };
}
