export default function BlockOverlay({ block, frames, onSelect }) {
  if (block) {
    const { left, top, right, bottom } = frames[block];
    return (
      <rect x={left} y={top} width={right - left} height={bottom - top} rx="4"
        clipPath="url(#block-road-clearance)" className="fill-white/45 stroke-forest/35" pointerEvents="none" vectorEffect="non-scaling-stroke" />
    );
  }

  return <>
    <defs>
      <filter id="block-label-shadow" x="-30%" y="-30%" width="160%" height="180%">
        <feDropShadow dx="0" dy="1" stdDeviation="1.2" floodColor="#14302a" floodOpacity="0.25" />
      </filter>
    </defs>
    {Object.entries(frames).map(([name, { left, top, right, bottom }]) => {
    const x = (left + right) / 2;
    const y = (top + bottom) / 2;
    const labelWidth = Math.max(24, name.length * 9 + 12);
    return (
      <g key={name} className="map-block cursor-pointer" role="button" tabIndex={0}
        aria-label={`Block ${name}`} onClick={() => onSelect(name)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onSelect(name);
          }
        }}>
        <rect x={left} y={top} width={right - left} height={bottom - top}
          clipPath="url(#block-road-clearance)" className="block-area fill-white/5 stroke-white/80"
          vectorEffect="non-scaling-stroke" strokeWidth="1.5" />
        <g className="block-label" pointerEvents="none" filter="url(#block-label-shadow)">
          <rect x={x - labelWidth / 2} y={y - 12} width={labelWidth} height="24" rx="7" className="fill-white" />
          <text x={x} y={y + 0.5} dominantBaseline="central" textAnchor="middle"
            className="fill-canopy font-sans font-semibold" fontSize="13" letterSpacing="0.02em">{name}</text>
        </g>
      </g>
    );
  })}
  </>;
}
