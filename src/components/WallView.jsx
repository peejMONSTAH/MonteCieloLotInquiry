import { useState } from 'react';
import { APARTMENT_BLOCKS, MAX_INTERMENTS, STATUS, WALL_FACES } from '../constants';
import { nicheOf } from '../lib/apartment';

// Elevation drawing in centimetres.
const CELL_W = 78;
const CELL_H = 62;
const FRAME = 9;
const BASE = 46;
const SLAB = 22;
const LEFT = 220;
const TOP = 70;

const surname = (lot) => {
  const name = lot.deceased[0]?.name;
  return name ? name.split(' ').slice(2).join(' ') || name : '';
};

function Person({ x, ground }) {
  // A 170 cm standing figure, drawn in a 44 × 170 box with its feet on the ground line.
  return (
    <g transform={`translate(${x} ${ground - 170})`} aria-hidden="true">
      <ellipse cx="22" cy="170" rx="30" ry="5" fill="#14302a" fillOpacity="0.12" />
      <circle cx="22" cy="12" r="11" fill="#2b4a42" />
      <path fill="#2b4a42" d="M9 29Q22 24 35 29Q41 31 41 38L40 88Q40 92 37 92L35 92L35 62L33 62L33 165Q33 170 28 170L25 170L24 104L20 104L19 170L16 170Q11 170 11 165L11 62L9 62L9 92L7 92Q4 92 4 88L3 38Q3 31 9 29Z" />
      <g stroke="#7d8a85" strokeWidth="1.2" fill="#7d8a85">
        <path d="M-18 0V170M-23 0H-13M-23 170H-13" fill="none" />
        <text x="-26" y="88" textAnchor="end" stroke="none" fontSize="14" fontWeight="600">1.7 m</text>
      </g>
    </g>
  );
}

export default function WallView({ block, lots, face, onFace, selectedId, filters, onSelect, onClose, panelOpen, leaving }) {
  const [hovered, setHovered] = useState(null);
  const { levels, columns } = APARTMENT_BLOCKS[block];
  const wallW = columns * CELL_W + (columns + 1) * FRAME;
  const wallH = BASE + levels * CELL_H + (levels + 1) * FRAME;
  const ground = TOP + SLAB + wallH;
  const width = LEFT + wallW + 120;
  const height = ground + 96;
  const onFaceLots = lots.map((lot) => ({ lot, niche: nicheOf(lot) })).filter(({ niche }) => niche.face === face);
  // At the west face you look east, so north (column 1) is on your left; at the east face it is on your right.
  const displayColumn = (column) => (face === 0 ? column - 1 : columns - column);
  const focusLot = hovered ?? lots.find((lot) => lot.id === selectedId && nicheOf(lot).face === face);
  const focusNiche = focusLot && nicheOf(focusLot);

  return (
    <div className={`absolute inset-0 z-[5] flex flex-col overflow-hidden ${leaving ? 'animate-[fade_260ms_ease-in_reverse_both]' : 'animate-[fade_320ms_ease-out_300ms_both]'}`}
      style={{ background: 'linear-gradient(180deg, #dfe8ea 0%, #eef1ee 55%, #f6f3ec 100%)' }}>
      <div className={`flex flex-wrap items-center justify-end gap-2 px-3 pt-[76px] sm:px-5 sm:pt-5 ${panelOpen ? 'lg:pr-[420px]' : ''}`}>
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

      <div className={`scroll-slim min-h-0 flex-1 overflow-x-auto px-3 sm:px-6 ${panelOpen ? 'lg:pr-[420px]' : ''}`}>
        <div className={`mx-auto flex h-full min-w-[720px] max-w-[1100px] items-center ${leaving ? 'animate-wall-sink' : 'animate-wall-rise'}`}
          style={{ transformOrigin: '50% 85%' }}>
          <svg viewBox={`0 0 ${width} ${height}`} className="h-auto max-h-full w-full" role="group"
            aria-label={`Block ${block}, ${WALL_FACES[face].toLowerCase()} niche wall`}>
            <defs>
              <linearGradient id="slab-shadow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#14302a" stopOpacity="0.18" />
                <stop offset="1" stopColor="#14302a" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="recess" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#bdb7ab" />
                <stop offset="1" stopColor="#d6d1c6" />
              </linearGradient>
              <linearGradient id="ground-fade-y" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0.35" stopColor="#fff" />
                <stop offset="1" stopColor="#000" />
              </linearGradient>
              <linearGradient id="ground-fade-x" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#000" />
                <stop offset="0.08" stopColor="#fff" />
                <stop offset="0.92" stopColor="#fff" />
                <stop offset="1" stopColor="#000" />
              </linearGradient>
              <mask id="ground-fade" maskContentUnits="objectBoundingBox">
                <rect width="1" height="1" fill="url(#ground-fade-y)" />
                <rect width="1" height="1" fill="url(#ground-fade-x)" style={{ mixBlendMode: 'multiply' }} />
              </mask>
              <pattern id="pavers" width="36" height="18" patternUnits="userSpaceOnUse">
                <path d="M0 17.5H36M18 0V18" stroke="#c9c4b9" strokeWidth="1" />
              </pattern>
            </defs>

            {/* Ground */}
            <g mask="url(#ground-fade)">
              <rect x="0" y={ground} width={width} height={height - ground} fill="#e2ded5" />
              <rect x="0" y={ground} width={width} height={height - ground} fill="url(#pavers)" />
              <path d={`M${LEFT + 60} ${height} L${LEFT + 260} ${ground + 30} H${LEFT + 300} L${LEFT + 110} ${height}Z`} fill="#c9a96e" fillOpacity="0.55" />
            </g>
            <text x={LEFT - 4} y={TOP - 30} fontSize="15" fontWeight="600" fill="#5f6b66">{face === 0 ? '← North' : '← South'}</text>
            <text x={LEFT + wallW + 4} y={TOP - 30} fontSize="15" fontWeight="600" fill="#5f6b66" textAnchor="end">{face === 0 ? 'South →' : 'North →'}</text>

            {/* Wall and roof slab */}
            <rect x={LEFT + wallW - 4} y={TOP + SLAB} width="26" height={wallH} fill="#cfcac0" />
            <rect x={LEFT} y={TOP + SLAB} width={wallW} height={wallH} fill="#ebe8e1" />
            <rect x={LEFT - 24} y={TOP} width={wallW + 56} height={SLAB} rx="2" fill="#f3f1ec" stroke="#d3cec4" />
            <rect x={LEFT} y={TOP + SLAB} width={wallW} height="26" fill="url(#slab-shadow)" />
            <rect x={LEFT} y={ground - BASE} width={wallW} height={BASE} fill="#e1ddd4" />

            {Array.from({ length: columns }, (_, c) => (
              <text key={c} x={LEFT + FRAME + displayColumn(c + 1) * (CELL_W + FRAME) + CELL_W / 2} y={ground - BASE / 2 + 5}
                textAnchor="middle" fontSize="13" fontWeight="600" fill="#8b958f">{c + 1}</text>
            ))}
            {Array.from({ length: levels }, (_, l) => (
              <text key={l} x={LEFT - 10} y={ground - BASE - FRAME - l * (CELL_H + FRAME) - CELL_H / 2 + 5}
                textAnchor="end" fontSize="13" fontWeight="600" fill="#8b958f">L{l + 1}</text>
            ))}

            {/* Niches */}
            {onFaceLots.map(({ lot, niche }) => {
              const status = STATUS[lot.status];
              const x = LEFT + FRAME + displayColumn(niche.column) * (CELL_W + FRAME);
              const y = ground - BASE - FRAME - niche.level * CELL_H - (niche.level - 1) * FRAME;
              const selected = lot.id === selectedId;
              const dimmed = !filters.has(lot.status) && !selected;
              const filled = lot.interments > 0;
              const label = filled ? surname(lot) : status.symbol;
              return (
                <g key={lot.id} role="button" tabIndex={0} className="wall-niche cursor-pointer"
                  aria-label={`Lot ${lot.id}, level ${niche.level}, column ${niche.column}, ${status.label.toLowerCase()}`}
                  aria-pressed={selected} style={{ opacity: dimmed ? 0.3 : 1 }}
                  onClick={() => onSelect(lot.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(lot.id); }
                  }}
                  onPointerEnter={() => setHovered(lot)} onPointerLeave={() => setHovered(null)}
                  onFocus={() => setHovered(lot)} onBlur={() => setHovered(null)}>
                  <rect x={x} y={y} width={CELL_W} height={CELL_H} fill="url(#recess)" />
                  <rect className="niche-face" x={x + 5} y={y + 5} width={CELL_W - 10} height={CELL_H - 10} rx="2"
                    fill={filled || lot.status === 'reserved' ? '#f8f6f1' : '#ddd8cd'}
                    stroke={selected ? '#a8844b' : status.color} strokeWidth={selected ? 4 : 1.5}
                    strokeDasharray={lot.status === 'candidate' ? '4 3' : undefined} />
                  <rect x={x + 5} y={y + CELL_H - 11} width={CELL_W - 10} height="6" fill={status.color} />
                  <text x={x + CELL_W / 2} y={y + CELL_H / 2 - 1} textAnchor="middle" dominantBaseline="central"
                    fontFamily="Cormorant Garamond, Georgia, serif" fontWeight="600" fontSize={filled ? (label.length > 9 ? 11 : 13) : 22}
                    fill={filled ? '#3d4a45' : status.text}>{label}</text>
                  {lot.status === 'partial' && <text x={x + CELL_W - 9} y={y + 15} textAnchor="end" fontSize="9" fontWeight="700" fill={status.text}>
                    {lot.interments}/{MAX_INTERMENTS}</text>}
                </g>
              );
            })}

            <Person x={70} ground={ground} />
            <g fill="#7d8a85" stroke="#7d8a85" strokeWidth="1.2">
              <path d={`M${LEFT + wallW + 46} ${TOP}V${ground}M${LEFT + wallW + 41} ${TOP}H${LEFT + wallW + 51}M${LEFT + wallW + 41} ${ground}H${LEFT + wallW + 51}`} fill="none" />
              <text x={LEFT + wallW + 56} y={(TOP + ground) / 2 + 5} stroke="none" fontSize="14" fontWeight="600">
                ≈ {((ground - TOP) / 100).toFixed(1)} m</text>
            </g>
          </svg>
        </div>
      </div>

      <div className={`flex min-h-[64px] items-center justify-center px-4 pb-4 sm:justify-end sm:px-5 sm:pb-5 ${panelOpen ? 'lg:pr-[420px]' : ''}`}>
        <p aria-live="polite" className="glass rounded-xl px-4 py-2.5 text-sm">
          {focusLot
            ? <><strong className="font-semibold">Lot {focusLot.id}</strong>
              <span className="text-muted"> · Level {focusNiche.level}, column {focusNiche.column} · {STATUS[focusLot.status].label}</span></>
            : <span className="text-muted">Select a niche for details · each niche holds up to {MAX_INTERMENTS} interments</span>}
        </p>
      </div>
    </div>
  );
}
