import { memo } from 'react';
import { GROUND_COLORS, STATUS, capacityOf } from '../constants';
import { bounds, centroid, svgPoints } from '../lib/geometry';

export default memo(function LotPolygon({ lot, dimmed, selected, interactive, onSelect, onHover, overview, showStatus }) {
  const status = STATUS[lot.status];
  const [x, y] = centroid(lot.points);
  const box = bounds(lot.points);
  const symbolSize = Math.min(15, (box.right - box.left) * 0.72, (box.bottom - box.top) * 0.8);
  const select = () => onSelect(lot.id);
  return (
    <g role={interactive ? 'button' : undefined} tabIndex={interactive ? 0 : undefined}
      aria-label={`Lot ${lot.id}, ${status.label.toLowerCase()}, ${lot.interments} of ${capacityOf(lot.section)} interments`} aria-pressed={interactive ? selected : undefined}
      className="map-lot"
      style={{ opacity: dimmed ? 0.24 : 1, pointerEvents: interactive ? undefined : 'none' }}
      onClick={interactive ? select : undefined}
      onPointerEnter={() => interactive && onHover(lot)}
      onPointerLeave={() => onHover(null)}
      onFocus={() => onHover(lot)} onBlur={() => onHover(null)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          select();
        }
      }}>
      <polygon points={svgPoints(lot.points)} vectorEffect="non-scaling-stroke"
        fill={selected ? status.text : showStatus ? status.color : 'white'}
        fillOpacity={selected ? 1 : showStatus ? (overview ? 0.46 : 0.84) : 0.18}
        stroke={selected ? '#c9a96e' : showStatus ? status.color : GROUND_COLORS.treeShade}
        strokeWidth={selected ? 3 : overview ? 0.35 : 0.8}
        strokeDasharray={lot.status === 'candidate' && !selected ? '2 2' : undefined} />
      {!overview && showStatus && <text x={x} y={y} textAnchor="middle" dominantBaseline="central"
        fill={selected ? '#fbfaf6' : status.text}
        fontSize={symbolSize} fontWeight="700" pointerEvents="none">{status.symbol}</text>}
    </g>
  );
});
