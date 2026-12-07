import { useMemo } from 'react';
import { MAX_INTERMENTS, STATUS, capacityOf } from '../constants';
import { currency } from '../lib/format';
import { isApartment } from '../lib/apartment';

const ORDER = ['available', 'partial', 'reserved', 'occupied', 'candidate'];

export default function BlockDirectory({ lots, blocks, totals, onSelect }) {
  const total = lots.length;
  const interments = useMemo(() => lots.reduce((sum, lot) => sum + lot.interments, 0), [lots]);
  const spaces = useMemo(() => lots.reduce((sum, lot) => sum + capacityOf(lot.section), 0), [lots]);
  const summary = useMemo(() => Object.fromEntries(blocks.map((name) => {
    const inBlock = lots.filter((lot) => lot.section === name);
    const open = inBlock.filter((lot) => lot.status === 'available');
    const prices = open.map((lot) => lot.price).filter((price) => price !== null);
    return [name, { total: inBlock.length, available: open.length, from: prices.length ? Math.min(...prices) : null }];
  })), [blocks, lots]);

  return (
    <div className="space-y-7">
      <section aria-labelledby="availability-heading" className="card p-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h3 id="availability-heading" className="text-sm font-medium text-muted">Available now</h3>
            <p className="mt-1 font-display text-5xl font-semibold leading-none tracking-tight text-canopy tabular-nums">
              {totals.available.toLocaleString()}</p>
          </div>
          <p className="pb-1 text-right text-sm text-muted">of <span className="font-semibold text-ink tabular-nums">{total.toLocaleString()}</span> lots<br />across {blocks.length} blocks</p>
        </div>
        <div className="mt-5 flex h-2 overflow-hidden rounded-full bg-cream" aria-hidden="true">
          {ORDER.filter((s) => totals[s]).map((status) => (
            <span key={status} style={{ width: `${(totals[status] / total) * 100}%`, backgroundColor: STATUS[status].color }} />
          ))}
        </div>
        <dl className="mt-4 grid grid-cols-4 gap-2">
          {ORDER.filter((s) => totals[s] && s !== 'candidate').map((status) => (
            <div key={status}>
              <dt className="flex items-center gap-1.5 text-xs text-muted">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: STATUS[status].color }} />{STATUS[status].short ?? STATUS[status].label}
              </dt>
              <dd className="mt-0.5 text-sm font-semibold tabular-nums">{Math.round((totals[status] / total) * 100)}%</dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 flex items-center justify-between gap-4 border-t border-line pt-4 text-sm">
          <span className="text-muted">Interments recorded</span>
          <span><strong className="font-semibold tabular-nums">{interments.toLocaleString()}</strong>
            <span className="text-muted"> of {spaces.toLocaleString()} spaces</span></span>
        </div>
        <p className="mt-1 text-xs text-muted">Ground lots hold up to {MAX_INTERMENTS} interments; niche walls hold 1 per niche.</p>
      </section>

      <section aria-labelledby="blocks-heading">
        <div className="mb-3 flex items-baseline justify-between">
          <h3 id="blocks-heading" className="font-display text-2xl font-semibold tracking-tight">Browse by block</h3>
          <span className="text-xs text-muted">Or select one on the map</span>
        </div>
        <ul className="grid grid-cols-2 gap-2.5">
          {blocks.map((name) => {
            const { available, total: count, from } = summary[name];
            const ratio = count ? available / count : 0;
            return (
              <li key={name}>
                <button type="button" onClick={() => onSelect(name)}
                  className="group flex h-full w-full flex-col rounded-2xl border border-line bg-white p-4 text-left shadow-soft transition duration-200 hover:-translate-y-0.5 hover:border-brass-light/70 hover:shadow-float">
                  <span className="flex w-full items-start justify-between">
                    <span>
                      <span className="block text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-muted">Block</span>
                      <span className="flex items-baseline gap-2">
                        <span className="font-display text-[1.75rem] font-semibold leading-none tracking-tight text-canopy">{name}</span>
                        {isApartment(name) && <span className="rounded-full bg-brass-soft px-2 py-0.5 text-[0.625rem] font-semibold uppercase tracking-wider text-amber">Niche wall</span>}
                      </span>
                    </span>
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" className="mt-1 text-muted/50 transition group-hover:translate-x-0.5 group-hover:text-brass">
                      <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <span className="mt-4 block h-1 w-full overflow-hidden rounded-full bg-cream">
                    <span className="block h-full rounded-full" style={{ width: `${ratio * 100}%`, backgroundColor: STATUS.available.color }} />
                  </span>
                  <span className="mt-2.5 block w-full text-xs leading-5">
                    <span className="block"><strong className="font-semibold tabular-nums text-ink">{available}</strong> <span className="text-muted">of {count} available</span></span>
                    <span className="block text-muted">{from !== null ? <>From <span className="font-medium text-ink">{currency.format(from)}</span></> : 'Price on request'}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
