import { useEffect, useRef } from 'react';

const ARRIVAL = [
  { title: 'Enter on the right', body: 'Keep right around the island and drive in through the lane marked ENTRANCE.' },
  { title: 'Pass the guardhouse', body: 'Slow down at the gate. The guards can point you to any block or niche wall.' },
  { title: 'Follow the avenue to the chapel', body: 'The tree-lined avenue runs about 100 m to the chapel roundabout. Keep right and go around counterclockwise.' },
  { title: 'Leave by the exit lane', body: 'On the way out, use the lane marked EXIT ONLY, on the other side of the island.' },
];

// Important details about the grounds, shown when the MONTE CIELO sign at the entrance is clicked.
export default function EntranceGuide({ totals, blocks, onClose, onAction }) {
  const panel = useRef(null);
  const lots = Object.values(totals).reduce((sum, count) => sum + count, 0);

  useEffect(() => { panel.current?.focus(); }, []);

  useEffect(() => {
    const close = (event) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [onClose]);

  const facts = [
    [lots.toLocaleString(), 'lots'],
    [(totals.available ?? 0).toLocaleString(), 'available'],
    [blocks, 'blocks'],
    ['2', 'niche walls'],
  ];

  return (
    <section ref={panel} tabIndex={-1} aria-labelledby="entrance-guide-title"
      className="scroll-slim fixed inset-x-0 bottom-0 z-40 max-h-[60dvh] animate-rise overflow-y-auto rounded-t-[1.75rem] border border-line bg-white shadow-float outline-none lg:absolute lg:inset-x-auto lg:bottom-5 lg:right-5 lg:top-5 lg:max-h-none lg:w-[380px] lg:animate-slide-in lg:rounded-3xl">
      <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-line lg:hidden" aria-hidden="true" />
      <div className="relative overflow-hidden bg-canopy px-6 pb-6 pt-5 text-ivory lg:pt-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-brass/20 blur-2xl" />
        <div className="relative flex items-start justify-between gap-3">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-brass-light">Main entrance</p>
          <button type="button" onClick={onClose} aria-label="Close entrance information"
            className="-mr-2 -mt-1 grid h-10 w-10 place-items-center rounded-full text-ivory/70 transition hover:bg-white/10 hover:text-ivory">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="m4 4 8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
          </button>
        </div>
        <h2 id="entrance-guide-title" className="relative mt-2 font-display text-[2.1rem] font-medium leading-[1.05]">Welcome to Monte Cielo</h2>
        <p className="relative mt-3 text-[0.9375rem] leading-relaxed text-ivory/75">
          Eternal Gardens, General Santos City. Every lot and niche is reached from this gate, along one avenue past the chapel.</p>
        <dl className="relative mt-5 grid grid-cols-4 gap-2">
          {facts.map(([value, label]) => (
            <div key={label} className="rounded-xl bg-white/10 px-2 py-2.5 text-center">
              <dd className="font-display text-xl font-medium leading-none">{value}</dd>
              <dt className="mt-1 text-[0.6875rem] leading-tight text-ivory/70">{label}</dt>
            </div>
          ))}
        </dl>
      </div>

      <div className="px-6 py-6">
        <h3 className="text-sm font-semibold text-ink">Arriving by car</h3>
        <ol className="mt-4 space-y-5">
          {ARRIVAL.map((step, index) => (
            <li key={step.title} className="flex gap-4">
              <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brass-soft font-display text-base font-medium text-canopy">{index + 1}</span>
              <div className="min-w-0">
                <p className="font-semibold text-ink">{step.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-7 rounded-2xl bg-paper p-4">
          <h3 className="text-sm font-semibold text-ink">On the grounds</h3>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex gap-3"><dt className="w-[5.5rem] shrink-0 font-semibold text-canopy">Chapel</dt><dd className="text-muted">On the roundabout, just inside the gate</dd></div>
            <div className="flex gap-3"><dt className="w-[5.5rem] shrink-0 font-semibold text-canopy">Blocks</dt><dd className="text-muted">Lettered lawn blocks on both sides of the avenue</dd></div>
            <div className="flex gap-3"><dt className="w-[5.5rem] shrink-0 font-semibold text-canopy">Niches</dt><dd className="text-muted">Blocks N and P are niche walls</dd></div>
          </dl>
          <button type="button" onClick={() => onAction('chapel')}
            className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-lg text-sm font-semibold text-forest underline-offset-4 hover:underline">
            Visit the chapel
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
          </button>
        </div>

        <button type="button" className="primary-button mt-6 w-full" onClick={() => onAction('person')}>
          Find a loved one
        </button>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <button type="button" className="secondary-button w-full" onClick={() => onAction('lot')}>Search by lot ID</button>
          <button type="button" className="secondary-button w-full" onClick={() => onAction('explore')}>Explore blocks</button>
        </div>
      </div>
    </section>
  );
}
