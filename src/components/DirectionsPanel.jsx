import { METERS_PER_UNIT } from '../lib/navigation';
import { formatDate } from '../lib/people';
import { describeNiche, nicheOf } from '../lib/apartment';
import { STATUS } from '../constants';
import LotShare from './LotShare';

const ICONS = {
  start: <path d="M4 14V6a4 4 0 0 1 8 0v8M2.5 14h11" />,
  straight: <path d="M8 13V3M4.5 6.5 8 3l3.5 3.5" />,
  left: <path d="M12 13V8a2 2 0 0 0-2-2H3.5M6.5 3 3.5 6l3 3" />,
  right: <path d="M4 13V8a2 2 0 0 1 2-2h6.5M9.5 3l3 3-3 3" />,
  roundabout: <><circle cx="8" cy="7" r="3" /><path d="M8 15v-5M8 4V1.5M6 3.5 8 1.5l2 2" /></>,
  arrive: <><path d="M8 14.5S3.5 10.2 3.5 6.8a4.5 4.5 0 0 1 9 0c0 3.4-4.5 7.7-4.5 7.7Z" /><circle cx="8" cy="6.8" r="1.6" /></>,
};

export default function DirectionsPanel({ guide, onEnd, onStreetView, onShowRoute, onZoomLot, onViewLot, onShowNiche }) {
  const { person, lot, route } = guide;
  const niche = nicheOf(lot);
  return (
    <div className="animate-fade space-y-6 p-5 sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <p className="eyebrow">Directions from the Main gate</p>
        <button type="button" className="ghost-button -mr-2.5" onClick={onEnd}>End</button>
      </div>

      {person ? (
        <div>
          <h2 className="font-display text-[2.4rem] font-medium leading-[1.05] text-canopy">{person.name}</h2>
          <p className="mt-2 text-sm text-muted">{formatDate(person.born)} – {formatDate(person.died)}</p>
          <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm shadow-soft ring-1 ring-line">
            <span className="font-semibold">Lot {lot.id}</span><span className="text-muted">Block {lot.section} · {niche ? describeNiche(niche) : `Row ${lot.row}`}</span>
          </p>
        </div>
      ) : (
        <div>
          <h2 className="font-display text-[2.4rem] font-medium leading-[1.05] text-canopy">Lot {lot.id}</h2>
          <p className="mt-2 text-sm text-muted">Block {lot.section} · {niche ? describeNiche(niche) : `Row ${lot.row}, position ${lot.number}`}</p>
          <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm shadow-soft ring-1 ring-line">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: STATUS[lot.status].color }} />
            <span className="font-semibold">{STATUS[lot.status].label}</span>
          </p>
        </div>
      )}

      <dl className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl bg-canopy px-4 py-3.5 text-ivory shadow-soft">
          <dt className="text-xs text-ivory/70">Walking distance</dt>
          <dd className="mt-1 font-display text-3xl font-medium leading-none tabular-nums">≈ {route.meters} m</dd>
        </div>
        <div className="rounded-2xl border border-line bg-white px-4 py-3.5 shadow-soft">
          <dt className="text-xs text-muted">Walking time</dt>
          <dd className="mt-1 font-display text-3xl font-medium leading-none tabular-nums text-canopy">{route.minutes} min</dd>
        </div>
      </dl>

      <LotShare lot={lot} />

      <ol aria-label="Walking directions" className="relative space-y-0">
        {route.steps.map((step, i) => {
          const last = i === route.steps.length - 1;
          return (
            <li key={i} className="relative flex gap-4 pb-5 last:pb-0">
              {!last && <span aria-hidden="true" className="absolute left-[17px] top-9 h-[calc(100%-2.25rem)] w-px bg-line" />}
              <span aria-hidden="true" className={`relative grid h-9 w-9 shrink-0 place-items-center rounded-full ${last ? 'bg-brass text-white' : i === 0 ? 'bg-canopy text-ivory' : 'border border-line bg-white text-canopy'}`}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{ICONS[step.icon]}</svg>
              </span>
              <div className="min-w-0 pt-1.5">
                <p className="text-[0.9375rem] leading-snug text-ink">{step.text}</p>
                {step.distance && <p className="mt-0.5 text-xs text-muted">{step.distance} m</p>}
              </div>
            </li>
          );
        })}
      </ol>

      <div className="grid grid-cols-2 gap-2">
        {onStreetView && (
          <button type="button" className="primary-button col-span-2" onClick={onStreetView}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="3.2" r="1.6" /><path d="M8 6v4l-2 4M8 10l2 4M5.5 8.5 8 6l2.5 2.5" /></svg>
            Walk it in street view
          </button>
        )}
        <button type="button" className="secondary-button" onClick={onShowRoute}>Full route</button>
        <button type="button" className="secondary-button" onClick={onZoomLot}>Zoom to lot</button>
        {onShowNiche && <button type="button" className="secondary-button col-span-2" onClick={onShowNiche}>Show niche on the wall</button>}
        <button type="button" className={`${onStreetView ? 'secondary-button' : 'primary-button'} col-span-2`} onClick={onViewLot}>View lot details</button>
      </div>
      <p className="text-xs leading-relaxed text-muted">Distances are estimates from the schematic map ({METERS_PER_UNIT} m per map unit). Follow posted signs and staff directions on site.</p>
    </div>
  );
}
