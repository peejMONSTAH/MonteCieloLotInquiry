import { useEffect, useState } from 'react';
import { STATUS, capacityOf } from '../constants';
import { preciseCurrency } from '../lib/format';
import { lifeYears } from '../lib/people';
import { nicheOf } from '../lib/apartment';
import { engravingNames } from '../lib/engraving';
import IntermentMeter from './IntermentMeter';
import InquiryForm from './InquiryForm';
import LotShare from './LotShare';

const STATUS_NOTE = {
  reserved: 'This lot is currently reserved. Browse nearby lots marked available to send an inquiry.',
  partial: 'This lot is partially occupied and is not offered for sale.',
  occupied: 'This lot is at full capacity and is not offered for sale.',
  candidate: 'Boundary and availability are still being verified against cemetery records.',
};

export default function LotDetailsPanel({ lot, onClose, onZoom, onInspect, onDirections, onLotDirections }) {
  const [inquiring, setInquiring] = useState(false);

  useEffect(() => {
    if (!lot) return undefined;
    const onKey = (event) => { if (event.key === 'Escape' && !event.defaultPrevented) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lot, onClose]);

  if (!lot) return null;
  const status = STATUS[lot.status];
  const niche = nicheOf(lot);
  const capacity = capacityOf(lot.section);
  const remaining = capacity - lot.interments;
  const specs = niche
    ? { Block: lot.section, Face: niche.faceName, Level: niche.level, Column: niche.column }
    : { Block: lot.section, Row: lot.row, Number: lot.number, Type: lot.status === 'candidate' ? 'Unverified' : lot.type };

  return (
    <aside aria-label="Lot details" data-map-panel
      className="scroll-slim fixed inset-x-0 bottom-0 z-40 max-h-[55dvh] animate-rise overflow-y-auto rounded-t-[1.75rem] border border-line bg-white shadow-float lg:absolute lg:inset-x-auto lg:bottom-5 lg:right-5 lg:top-5 lg:max-h-none lg:w-[380px] lg:animate-slide-in lg:rounded-3xl">
      <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-line lg:hidden" aria-hidden="true" />
      <div className="relative overflow-hidden px-6 pb-6 pt-5 lg:pt-6">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-32 opacity-70"
          style={{ background: `radial-gradient(120% 100% at 0% 0%, ${status.color}40, transparent 70%)` }} />
        <div className="relative flex items-start justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 text-xs font-semibold ring-1 ring-inset"
            style={{ color: status.text, '--tw-ring-color': `${status.color}aa` }}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: status.text }} />{status.label}
          </span>
          <button type="button" aria-label="Close lot details" onClick={onClose}
            className="-mr-2 -mt-1 grid h-10 w-10 place-items-center rounded-full text-muted transition hover:bg-paper hover:text-ink">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="m4 4 8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
          </button>
        </div>
        <p className="relative mt-4 text-xs font-medium uppercase tracking-[0.16em] text-muted">Block {lot.section} · {niche ? `${niche.faceName}, level ${niche.level}` : `Row ${lot.row}`}</p>
        <h2 className="relative mt-1 font-display text-[2.6rem] font-medium leading-none text-canopy">Lot {lot.id}</h2>

        <div className="relative mt-6 rounded-2xl bg-paper px-5 py-4">
          <p className="text-xs font-medium text-muted">{lot.price === null ? 'Price' : 'Listed price'}</p>
          <p className="mt-1 font-display text-[2rem] font-medium leading-none tabular-nums text-ink">
            {lot.price === null ? 'Upon request' : preciseCurrency.format(lot.price)}</p>
        </div>

        <div className="mt-4"><LotShare lot={lot} /></div>
        {onInspect && engravingNames(lot).length > 0 && <button type="button"
          className="secondary-button mt-2.5 w-full" onClick={onInspect}>
          Read inscription
        </button>}

        <section aria-labelledby="interments-heading" className="mt-3 rounded-2xl border border-line px-5 py-4">
          <div className="flex items-baseline justify-between gap-3">
            <h3 id="interments-heading" className="text-xs font-medium text-muted">Interments</h3>
            <p className="text-sm"><span className="font-display text-2xl font-medium leading-none tabular-nums text-ink">{lot.interments}</span>
              <span className="text-muted"> of {capacity}</span></p>
          </div>
          <div className="mt-3"><IntermentMeter count={lot.interments} capacity={capacity} color={status.text} /></div>
          <p className="mt-2.5 text-xs text-muted">
            {remaining === 0 ? 'At full capacity' : `${remaining} ${remaining === 1 ? 'space' : 'spaces'} remaining`}
            {' · '}{niche ? 'one interment per niche' : `up to ${capacity} interments per lot`}</p>
        </section>

        <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line">
          {Object.entries(specs).map(([label, value]) => (
            <div key={label} className="bg-white px-4 py-3">
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="mt-0.5 font-semibold capitalize">{value}</dd>
            </div>
          ))}
        </dl>

        {lot.deceased.length > 0 && <section aria-labelledby="interred-heading" className="mt-5">
          <h3 id="interred-heading" className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">Interred here</h3>
          <ul className="mt-2 divide-y divide-line rounded-2xl border border-line">
            {lot.deceased.map((person, index) => (
              <li key={index} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{person.name}</span>
                  <span className="block text-xs text-muted">{lifeYears(person)}</span>
                </span>
                <button type="button" className="ghost-button shrink-0" onClick={() => onDirections(index)}
                  aria-label={`Directions to ${person.name}`}>
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M8 14.5S3.5 10.2 3.5 6.8a4.5 4.5 0 0 1 9 0c0 3.4-4.5 7.7-4.5 7.7Z" /><circle cx="8" cy="6.8" r="1.6" /></svg>
                  Directions
                </button>
              </li>
            ))}
          </ul>
        </section>}

        {lot.notes && <div className="mt-5">
          <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">About this lot</h3>
          <p className="mt-2 break-words text-sm leading-relaxed text-ink/80">{lot.notes}</p>
        </div>}

        <div className="mt-6 space-y-2.5">
          {!inquiring && <button type="button" className="secondary-button w-full" onClick={onLotDirections}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 14.5S3.5 10.2 3.5 6.8a4.5 4.5 0 0 1 9 0c0 3.4-4.5 7.7-4.5 7.7Z" /><circle cx="8" cy="6.8" r="1.6" />
            </svg>
            Get directions from the main gate
          </button>}
          {lot.status === 'available'
            ? (inquiring
              ? <InquiryForm lotId={lot.id} onCancel={() => setInquiring(false)} />
              : <button type="button" className="primary-button w-full" onClick={() => setInquiring(true)}>
                Request information
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>)
            : <p className="rounded-2xl bg-paper px-4 py-3 text-sm leading-relaxed text-muted">{STATUS_NOTE[lot.status]}</p>}
          {!inquiring && <button type="button" className="ghost-button w-full justify-center" onClick={onZoom}>Center on map</button>}
        </div>
      </div>
    </aside>
  );
}
