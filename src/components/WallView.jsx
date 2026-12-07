import { useEffect, useRef, useState } from 'react';
import { APARTMENT_BLOCKS, STATUS, WALL_FACES, capacityOf } from '../constants';
import { nicheOf } from '../lib/apartment';

const FRAME = 8; // concrete between niches, in pixels
const GUTTER_LEFT = 34; // level labels
const GUTTER_RIGHT = 16; // wall's side shadow
const SLAB = 16;
const COMPASS = 26;
const PLINTH = 30; // column numbers
const MIN_CELL_W = 46;
// Niche height as a share of its width, so niches stay niche-shaped whatever the space.
const MIN_RATIO = 0.62;
const MAX_RATIO = 1.35;

const surname = (lot) => {
  const name = lot.deceased[0]?.name;
  return name ? name.split(' ').slice(2).join(' ') || name : '';
};

// Largest niche size that fits the wall into the available width and height.
function fitCells(width, height, columns, levels) {
  const byWidth = (width - GUTTER_LEFT - GUTTER_RIGHT - (columns + 1) * FRAME) / columns;
  const byHeight = (height - COMPASS - SLAB - PLINTH - (levels + 1) * FRAME) / levels;
  let cellW = Math.max(MIN_CELL_W, byWidth);
  let cellH = Math.min(byHeight, cellW * MAX_RATIO);
  if (cellH < cellW * MIN_RATIO) {
    cellH = Math.max(MIN_CELL_W * MIN_RATIO, byHeight);
    cellW = Math.max(MIN_CELL_W, Math.min(cellW, cellH / MIN_RATIO));
  }
  return { cellW: Math.floor(cellW), cellH: Math.floor(cellH) };
}

export default function WallView({ block, lots, face, onFace, selectedId, filters, onSelect, onClose, panelOpen, leaving }) {
  const area = useRef(null);
  const [size, setSize] = useState(null);
  const [hovered, setHovered] = useState(null);
  const { levels, columns } = APARTMENT_BLOCKS[block];
  const capacity = capacityOf(block);

  // Keeps the selected niche in view when the wall is wider than the space (e.g. beside the details panel).
  useEffect(() => {
    const node = selectedId && area.current?.querySelector(`[data-lot="${CSS.escape(selectedId)}"]`);
    node?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [selectedId, face, size, panelOpen]);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width, height });
    });
    observer.observe(area.current);
    return () => observer.disconnect();
  }, []);

  const onFaceLots = lots.map((lot) => ({ lot, niche: nicheOf(lot) })).filter(({ niche }) => niche.face === face);
  // At the west face you look east, so north (column 1) is on your left; at the east face it is on your right.
  const displayColumn = (column) => (face === 0 ? column - 1 : columns - column);
  const focusLot = hovered ?? lots.find((lot) => lot.id === selectedId && nicheOf(lot).face === face);
  const focusNiche = focusLot && nicheOf(focusLot);

  let wall = null;
  if (size) {
    const { cellW, cellH } = fitCells(size.width, size.height, columns, levels);
    const wallW = columns * cellW + (columns + 1) * FRAME;
    const bodyH = levels * cellH + (levels + 1) * FRAME + PLINTH;
    const width = GUTTER_LEFT + wallW + GUTTER_RIGHT;
    const height = COMPASS + SLAB + bodyH;
    const left = GUTTER_LEFT;
    const top = COMPASS + SLAB;
    const base = top + bodyH - PLINTH; // bottom edge of the lowest niches
    const nameSize = Math.min(18, Math.max(10, cellW * 0.16));
    const cellX = (column) => left + FRAME + displayColumn(column) * (cellW + FRAME);
    const cellY = (level) => base - FRAME - level * cellH - (level - 1) * FRAME;
    const inset = Math.max(4, Math.round(cellW * 0.06));

    wall = (
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="group" className="shrink-0"
        aria-label={`Block ${block}, ${WALL_FACES[face].toLowerCase()} niche wall`}>
        <defs>
          <linearGradient id="slab-shadow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#14302a" stopOpacity="0.16" />
            <stop offset="1" stopColor="#14302a" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="recess" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#bdb7ab" />
            <stop offset="1" stopColor="#d6d1c6" />
          </linearGradient>
        </defs>

        <text x={left} y={16} fontSize="13" fontWeight="600" fill="#5f6b66">{face === 0 ? '← North' : '← South'}</text>
        <text x={left + wallW} y={16} fontSize="13" fontWeight="600" fill="#5f6b66" textAnchor="end">{face === 0 ? 'South →' : 'North →'}</text>

        {/* Wall, roof slab and plinth */}
        <rect x={left + wallW - 2} y={top} width={GUTTER_RIGHT} height={bodyH} fill="#cfcac0" />
        <rect x={left} y={top} width={wallW} height={bodyH} fill="#ebe8e1" />
        <rect x={left - 10} y={COMPASS} width={wallW + 10 + GUTTER_RIGHT} height={SLAB} rx="2" fill="#f3f1ec" stroke="#d3cec4" />
        <rect x={left} y={top} width={wallW} height="20" fill="url(#slab-shadow)" />
        <rect x={left} y={base} width={wallW} height={PLINTH} fill="#e1ddd4" />

        {Array.from({ length: columns }, (_, c) => (
          <text key={c} x={cellX(c + 1) + cellW / 2} y={base + PLINTH / 2 + 4}
            textAnchor="middle" fontSize="12" fontWeight="600" fill="#8b958f">{c + 1}</text>
        ))}
        {Array.from({ length: levels }, (_, l) => (
          <text key={l} x={left - 8} y={cellY(l + 1) + cellH / 2 + 4}
            textAnchor="end" fontSize="12" fontWeight="600" fill="#8b958f">L{l + 1}</text>
        ))}

        {onFaceLots.map(({ lot, niche }) => {
          const status = STATUS[lot.status];
          const x = cellX(niche.column);
          const y = cellY(niche.level);
          const selected = lot.id === selectedId;
          const dimmed = !filters.has(lot.status) && !selected;
          const filled = lot.interments > 0;
          const label = filled ? surname(lot) : status.symbol;
          return (
            <g key={lot.id} data-lot={lot.id} role="button" tabIndex={0} className="wall-niche cursor-pointer"
              aria-label={`Lot ${lot.id}, level ${niche.level}, column ${niche.column}, ${status.label.toLowerCase()}`}
              aria-pressed={selected} style={{ opacity: dimmed ? 0.3 : 1 }}
              onClick={() => onSelect(lot.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(lot.id); }
              }}
              onPointerEnter={() => setHovered(lot)} onPointerLeave={() => setHovered(null)}
              onFocus={() => setHovered(lot)} onBlur={() => setHovered(null)}>
              <rect x={x} y={y} width={cellW} height={cellH} fill="url(#recess)" />
              <rect className="niche-face" x={x + inset} y={y + inset} width={cellW - inset * 2} height={cellH - inset * 2} rx="2"
                fill={filled || lot.status === 'reserved' ? '#f8f6f1' : '#ddd8cd'}
                stroke={selected ? '#a8844b' : status.color} strokeWidth={selected ? 4 : 1.5}
                strokeDasharray={lot.status === 'candidate' ? '4 3' : undefined} />
              <rect x={x + inset} y={y + cellH - inset - Math.max(5, cellH * 0.07)} width={cellW - inset * 2}
                height={Math.max(5, cellH * 0.07)} fill={status.color} />
              <text x={x + cellW / 2} y={y + cellH / 2 - 2} textAnchor="middle" dominantBaseline="central"
                fontFamily="'Newsreader Variable', Newsreader, Georgia, serif" fontWeight="500"
                fontSize={filled ? (label.length > 9 ? nameSize * 0.85 : nameSize) : nameSize * 1.6}
                fill={filled ? '#3d4a45' : status.text}>{label}</text>
              {lot.status === 'partial' && <text x={x + cellW - inset - 4} y={y + inset + 11} textAnchor="end" fontSize="10" fontWeight="700" fill={status.text}>
                {lot.interments}/{capacity}</text>}
            </g>
          );
        })}
      </svg>
    );
  }

  const shift = panelOpen ? 'lg:right-[420px]' : '';

  return (
    <div className={`absolute inset-0 z-[5] overflow-hidden ${leaving ? 'animate-[fade_260ms_ease-in_reverse_both]' : 'animate-[fade_320ms_ease-out_300ms_both]'}`}
      style={{ background: 'linear-gradient(180deg, #dfe8ea 0%, #eef1ee 60%, #f3f1ea 100%)' }}>
      <div ref={area} className={`scroll-slim absolute bottom-[76px] left-3 right-3 top-[132px] flex items-center overflow-x-auto sm:left-6 sm:right-6 sm:top-[88px] ${shift}`}>
        <div className={`m-auto ${leaving ? 'animate-wall-sink' : 'animate-wall-rise'}`} style={{ transformOrigin: '50% 100%' }}>
          {wall}
        </div>
      </div>

      <div className={`absolute right-3 top-[76px] flex flex-wrap items-center justify-end gap-2 sm:right-5 sm:top-5 ${shift}`}>
        <div role="radiogroup" aria-label="Wall face" className="glass flex gap-1 rounded-xl p-1">
          {WALL_FACES.map((label, index) => (
            <button key={label} type="button" role="radio" aria-checked={face === index} onClick={() => onFace(index)}
              className={`min-h-9 rounded-lg px-3 text-sm font-medium transition ${face === index ? 'bg-canopy text-ivory shadow-soft' : 'text-muted hover:text-ink'}`}>
              {label}
            </button>
          ))}
        </div>
        <button type="button" className="glass inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-canopy transition hover:bg-white" onClick={onClose}>
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d="m8 2 6 3.2L8 8.4 2 5.2 8 2Z" /><path d="m2 8.6 6 3.2 6-3.2" /></svg>
          Plan view
        </button>
      </div>

      <p aria-live="polite" className={`glass absolute bottom-3 right-3 max-w-[calc(100%-1.5rem)] truncate rounded-xl px-4 py-2.5 text-sm sm:bottom-5 sm:right-5 ${panelOpen ? 'lg:hidden' : ''}`}>
        {focusLot
          ? <><strong className="font-semibold">Lot {focusLot.id}</strong>
            <span className="text-muted"> · Level {focusNiche.level}, column {focusNiche.column} · {STATUS[focusLot.status].label}</span></>
          : <span className="text-muted">Select a niche for details · {capacity} {capacity === 1 ? 'interment' : 'interments'} per niche</span>}
      </p>
    </div>
  );
}
