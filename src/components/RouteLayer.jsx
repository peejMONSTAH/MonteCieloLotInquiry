import { useState } from 'react';
import { useTransformEffect } from 'react-zoom-pan-pinch';
import { GATE } from '../lib/navigation';

const line = (points) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join(' ');

// Walking route from the gate to a lot. `unit` is map units per screen pixel at zoom 1,
// so strokes and markers keep the same on-screen size at every zoom level.
export default function RouteLayer({ route, unit }) {
  const [scale, setScale] = useState(1);
  useTransformEffect(({ state }) => { setScale(state.scale); });
  const px = (value) => (value * unit) / scale;
  const main = route.walk ? route.points.slice(0, -1) : route.points;
  const walk = route.walk ? route.points.slice(-2) : null;
  const [tx, ty] = route.points.at(-1);
  const d = line(route.points);
  const seconds = Math.min(14, Math.max(5, route.length / 90));

  return (
    <g pointerEvents="none" aria-hidden="true">
      <path d={line(main)} fill="none" stroke="#fff" strokeOpacity="0.95" strokeWidth={px(10)} strokeLinecap="round" strokeLinejoin="round" />
      <path d={line(main)} fill="none" stroke="#14302a" strokeWidth={px(5)} strokeLinecap="round" strokeLinejoin="round"
        pathLength="1" strokeDasharray="1 1" className="route-draw" />
      <path d={line(main)} fill="none" stroke="#e2c58f" strokeWidth={px(1.8)} strokeLinecap="round" strokeLinejoin="round"
        strokeDasharray={`${px(2)} ${px(10)}`} className="route-flow" style={{ '--dash': px(12) }} />
      {walk && <path d={line(walk)} fill="none" stroke="#14302a" strokeWidth={px(2.5)} strokeLinecap="round"
        strokeDasharray={`${px(1)} ${px(6)}`} />}

      <circle className="route-motion" r={px(5)} fill="#c9a96e" stroke="#fff" strokeWidth={px(2)}>
        <animateMotion dur={`${seconds}s`} repeatCount="indefinite" path={d} keyPoints="0;1" keyTimes="0;1" calcMode="linear" />
      </circle>

      <g transform={`translate(${GATE.x} ${GATE.y + 4}) scale(${px(1)})`}>
        <circle r="9" fill="#14302a" stroke="#fff" strokeWidth="3" />
        <circle r="3" fill="#c9a96e" />
        <g transform="translate(-58 -11)">
          <rect width="44" height="22" rx="11" fill="#14302a" />
          <text x="22" y="11.5" textAnchor="middle" dominantBaseline="central" fill="#fbfaf6" fontSize="11" fontWeight="600">Start</text>
        </g>
      </g>

      <g transform={`translate(${tx} ${ty}) scale(${px(1)})`}>
        <circle className="route-motion" r="10" fill="#c9a96e" fillOpacity="0.35">
          <animate attributeName="r" values="8;26" dur="1.8s" repeatCount="indefinite" />
          <animate attributeName="fill-opacity" values="0.45;0" dur="1.8s" repeatCount="indefinite" />
        </circle>
        <path d="M0 0C-3-6-12-12-12-21a12 12 0 0 1 24 0C12-12 3-6 0 0Z" fill="#14302a" stroke="#fff" strokeWidth="2.5" />
        <circle cy="-21" r="4.5" fill="#c9a96e" />
      </g>
    </g>
  );
}
