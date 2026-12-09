import { useMemo, useState } from 'react';
import { APARTMENT_BLOCKS, BLOCK_BOUNDS, MAP, STATUS, capacityOf } from '../constants';
import { isApartment } from '../lib/apartment';
import { currency } from '../lib/format';
import CemeteryGrounds from './CemeteryGrounds';

const ORDER = ['available', 'partial', 'reserved', 'occupied', 'candidate'];

const LENSES = [
  { id: 'all', label: 'All 28 blocks' },
  { id: 'open', label: 'Most available' },
  { id: 'niches', label: 'Niche walls (N & P)' },
];

export default function MasterplanExplorer({ lots, onSelectBlock, onOpenLandmark }) {
  const [activeBlock, setActiveBlock] = useState('A1');
  const [hoveredBlock, setHoveredBlock] = useState(null);
  const [lens, setLens] = useState('all');

  const blockStats = useMemo(() => {
    if (!lots) return {};
    const grouped = {};
    for (const lot of lots) {
      if (!grouped[lot.section]) grouped[lot.section] = [];
      grouped[lot.section].push(lot);
    }
    return Object.fromEntries(
      Object.entries(grouped).map(([section, items]) => {
        const counts = Object.fromEntries(ORDER.map((status) => [status, 0]));
        let interments = 0;
        let spaces = 0;
        let minPrice = null;
        for (const lot of items) {
          counts[lot.status] = (counts[lot.status] ?? 0) + 1;
          interments += lot.interments;
          spaces += capacityOf(section);
          if (lot.status === 'available' && lot.price !== null) {
            minPrice = minPrice === null ? lot.price : Math.min(minPrice, lot.price);
          }
        }
        return [section, {
          total: items.length,
          counts,
          interments,
          spaces,
          minPrice,
          openRate: items.length ? counts.available / items.length : 0,
        }];
      }),
    );
  }, [lots]);

  const focused = hoveredBlock ?? activeBlock;
  const stats = blockStats[focused];
  const apartment = APARTMENT_BLOCKS[focused];

  function matchesLens(section) {
    if (lens === 'niches') return isApartment(section);
    if (lens === 'open') return (blockStats[section]?.openRate ?? 0) >= 0.48;
    return true;
  }

  return (
    <div className="grid items-stretch gap-8 lg:grid-cols-[1.08fr_0.92fr]">
      {/* Architectural blueprint */}
      <div className="flex flex-col overflow-hidden rounded-3xl border border-line bg-ivory shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-white px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-forest" />
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-canopy">
              Grounds Masterplan · {MAP.width} × {MAP.height}
            </span>
          </div>
          <div role="group" aria-label="Masterplan filter" className="flex flex-wrap gap-1 rounded-xl bg-paper p-1">
            {LENSES.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={lens === item.id}
                onClick={() => {
                  setLens(item.id);
                  if (item.id === 'niches' && !isApartment(activeBlock)) setActiveBlock('N');
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  lens === item.id ? 'bg-white text-canopy shadow-soft' : 'text-muted hover:text-ink'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative flex flex-1 items-center justify-center bg-lawn/70 p-4 sm:p-6">
          <svg
            viewBox={`0 0 ${MAP.width} ${MAP.height}`}
            className="max-h-[540px] w-full max-w-[410px] rounded-2xl border border-line bg-[#e1e9e9] shadow-soft"
            role="img"
            aria-label="Interactive masterplan of Monte Cielo Eternal Gardens blocks"
          >
            <CemeteryGrounds showRoads showTrees showLabels showGate />

            {Object.entries(BLOCK_BOUNDS).map(([section, box]) => {
              const isSelected = focused === section;
              const activeInLens = matchesLens(section);
              const w = box.right - box.left;
              const h = box.bottom - box.top;
              const cx = (box.left + box.right) / 2;
              const cy = (box.top + box.bottom) / 2;

              return (
                <g
                  key={section}
                  role="button"
                  tabIndex={0}
                  aria-label={`Inspect Block ${section}`}
                  className="cursor-pointer outline-none"
                  onMouseEnter={() => setHoveredBlock(section)}
                  onMouseLeave={() => setHoveredBlock(null)}
                  onFocus={() => setHoveredBlock(section)}
                  onBlur={() => setHoveredBlock(null)}
                  onClick={() => setActiveBlock(section)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setActiveBlock(section);
                    }
                  }}
                >
                  <rect
                    x={box.left}
                    y={box.top}
                    width={w}
                    height={h}
                    rx={3}
                    fill={isSelected ? '#14302a' : activeInLens ? '#87bfa7' : '#d9d2c2'}
                    fillOpacity={isSelected ? 0.24 : activeInLens ? 0.36 : 0.28}
                    stroke={isSelected ? '#14302a' : activeInLens ? '#1f4a3f' : '#a5b4b0'}
                    strokeWidth={isSelected ? 2.4 : 1}
                    style={{ transition: 'all 160ms ease' }}
                  />
                  <rect
                    x={cx - 14}
                    y={cy - 10}
                    width={28}
                    height={20}
                    rx={5}
                    fill={isSelected ? '#14302a' : '#fbfaf6'}
                    fillOpacity={isSelected ? 0.96 : activeInLens ? 0.92 : 0.7}
                    stroke={isSelected ? '#c9a96e' : '#d3ccbc'}
                    strokeWidth={1}
                  />
                  <text
                    x={cx}
                    y={cy + 4}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill={isSelected ? '#fbfaf6' : '#14302a'}
                    style={{ pointerEvents: 'none' }}
                  >
                    {section}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-white px-5 py-3 text-xs text-muted">
          <span>Select any block on the plan to inspect live inventory</span>
          <button
            type="button"
            onClick={() => onOpenLandmark('entrance')}
            className="font-semibold text-forest underline-offset-4 hover:underline"
          >
            View Main Gate arrival rules →
          </button>
        </div>
      </div>

      {/* Live Block Dossier */}
      <div className="flex flex-col justify-between rounded-3xl border border-line bg-white p-6 shadow-soft sm:p-8">
        <div>
          <div className="flex items-start justify-between gap-4 border-b border-line pb-5">
            <div>
              <p className="eyebrow">{apartment ? 'Apartment niche wall' : 'Lawn memorial block'}</p>
              <h3 className="mt-1.5 font-display text-4xl font-medium text-canopy">
                Block {focused}
              </h3>
            </div>
            {stats && (
              <div className="text-right">
                <p className="text-xs text-muted">Available now</p>
                <p className="mt-0.5 font-display text-3xl font-medium tabular-nums text-forest">
                  {stats.counts.available}
                  <span className="text-base font-normal text-muted"> / {stats.total}</span>
                </p>
              </div>
            )}
          </div>

          {!stats ? (
            <div className="mt-6 space-y-3">
              <div className="h-3 animate-pulse rounded-full bg-cream" />
              <div className="h-24 animate-pulse rounded-2xl bg-cream" />
            </div>
          ) : (
            <>
              {/* Availability bar */}
              <div className="mt-6">
                <div className="flex h-2.5 overflow-hidden rounded-full bg-cream">
                  {ORDER.filter((s) => stats.counts[s] > 0).map((status) => (
                    <span
                      key={status}
                      style={{
                        width: `${(stats.counts[status] / stats.total) * 100}%`,
                        backgroundColor: STATUS[status].color,
                      }}
                    />
                  ))}
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {ORDER.filter((s) => s !== 'candidate' && stats.counts[s] > 0).map((status) => (
                    <div key={status} className="rounded-xl bg-paper px-3 py-2.5">
                      <dt className="flex items-center gap-1.5 text-[0.7rem] text-muted">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: STATUS[status].color }} />
                        {STATUS[status].short ?? STATUS[status].label}
                      </dt>
                      <dd className="mt-1 font-display text-xl font-medium tabular-nums text-ink">
                        {stats.counts[status]}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              {/* Architectural specifications */}
              <dl className="mt-6 divide-y divide-line border-y border-line text-sm">
                <div className="flex items-center justify-between py-3">
                  <dt className="text-muted">Format</dt>
                  <dd className="font-medium text-ink">
                    {apartment
                      ? `${apartment.levels} levels × ${apartment.columns} columns (West & East faces)`
                      : '12 rows × 8 lots per row'}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-3">
                  <dt className="text-muted">Interment capacity</dt>
                  <dd className="font-medium tabular-nums text-ink">
                    {(stats.spaces - stats.interments).toLocaleString()} of {stats.spaces.toLocaleString()} spaces open
                  </dd>
                </div>
                <div className="flex items-center justify-between py-3">
                  <dt className="text-muted">Listed pricing from</dt>
                  <dd className="font-display text-lg font-medium tabular-nums text-canopy">
                    {stats.minPrice !== null ? currency.format(stats.minPrice) : 'Inquiry only'}
                  </dd>
                </div>
              </dl>

              {/* Quick block switcher pills */}
              <div className="mt-6">
                <p className="text-xs font-medium text-muted">Featured areas</p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {[
                    ['A1', 'Near Chapel · A1'],
                    ['D1', 'Central · D1'],
                    ['E1', 'West Lawn · E1'],
                    ['M', 'East Lawn · M'],
                    ['N', 'Niche Wall · N'],
                    ['P', 'Niche Wall · P'],
                  ].map(([code, label]) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setActiveBlock(code)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                        focused === code
                          ? 'border-canopy bg-canopy text-ivory'
                          : 'border-line bg-ivory text-ink hover:border-canopy/40'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="mt-8 flex flex-wrap gap-3 border-t border-line pt-6">
          <button
            type="button"
            onClick={() => onSelectBlock(focused)}
            className="primary-button flex-1"
          >
            {apartment ? `Inspect Block ${focused} in 3D` : `Explore Block ${focused} in 3D`}
          </button>
          <button
            type="button"
            onClick={() => onOpenLandmark('chapel')}
            className="secondary-button"
          >
            Chapel guide
          </button>
        </div>
      </div>
    </div>
  );
}
