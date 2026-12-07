import { STATUS, capacityOf } from '../constants';

export default function BlockSelector({ block, counts, total, interments, onOverview, onZoom, onWall, wallOpen }) {
  if (!block) return null;
  const spaces = total * capacityOf(block);
  const tiles = ['available', 'partial', 'reserved', 'occupied'].filter((status) => counts[status] > 0 || status === 'available');

  return (
    <div>
      <button type="button" className="ghost-button -ml-2.5 hidden lg:inline-flex" onClick={onOverview}>
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16"><path d="M10 3.5 5.5 8 10 12.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        All blocks
      </button>
      <div className="mt-3 flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{onWall ? 'Apartment niches' : 'Lot plan'}</p>
          <h2 className="mt-1 font-display text-5xl font-semibold leading-none tracking-tight text-canopy">Block {block}</h2>
        </div>
        <button className="secondary-button shrink-0" type="button" onClick={onZoom}>
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M2 5.5V2h3.5M14 5.5V2h-3.5M2 10.5V14h3.5M14 10.5V14h-3.5" />
          </svg>
          Fit block
        </button>
      </div>
      {onWall && <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-line bg-white p-3 pl-4 shadow-soft">
        <p className="text-sm leading-snug text-muted"><span className="font-semibold text-ink">Two-sided niche wall</span><br />4 levels per face · 1 interment each</p>
        <button type="button" className={`shrink-0 whitespace-nowrap ${wallOpen ? 'secondary-button' : 'primary-button'}`} onClick={wallOpen ? onZoom : onWall}>
          {wallOpen ? 'Plan view' : 'Wall view'}
        </button>
      </div>}
      <p className="mt-3 text-sm text-muted" role="status">
        <span className="font-semibold text-ink">{counts.available}</span> of {total} lots available
        {counts.candidate > 0 && ` · ${counts.candidate} candidates`}
      </p>
      <p className="mt-1 text-sm text-muted">
        <span className="font-semibold text-ink">{interments.toLocaleString()}</span> interments
        · {(spaces - interments).toLocaleString()} of {spaces.toLocaleString()} spaces open
      </p>
      <dl className="mt-5 grid grid-cols-2 gap-2.5">
        {tiles.map((status) => (
          <div key={status} className="flex min-w-0 items-center justify-between gap-2 rounded-2xl border border-line bg-white px-4 py-3 shadow-soft">
            <dt className="flex items-center gap-1.5 text-xs text-muted">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: STATUS[status].color }} /><span className="truncate">{STATUS[status].label}</span>
            </dt>
            <dd className="font-display text-3xl font-semibold leading-none tabular-nums text-canopy">{counts[status]}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
