import { useEffect, useRef } from 'react';

const STEPS = [
  {
    title: 'Search for a loved one',
    body: 'Choose Loved one in the sidebar and start typing a name. Pick the right person from the suggestions, matched by name, years and lot.',
    action: 'person',
    label: 'Search by name',
  },
  {
    title: 'Follow the walking route',
    body: 'A route from the main gate is drawn on the map, with turn-by-turn directions, distance and walking time. At the chapel roundabout, keep right and go around counterclockwise.',
  },
  {
    title: 'Find a lot by its ID',
    body: 'Choose Lot ID and enter a lot number such as A1-01-02. The map flies to the lot and opens its details.',
    action: 'lot',
    label: 'Search by lot ID',
  },
  {
    title: 'Explore the blocks',
    body: 'Click a block label to see its lots, colored by status. Click a lot for its interments, price and an inquiry form. Blocks N and P are niche walls.',
    action: 'explore',
    label: 'Explore blocks',
  },
];

const TIPS = [
  ['Drag', 'to move around the map'],
  ['Right-drag', 'or two fingers to rotate and tilt'],
  ['Scroll', 'or pinch to zoom'],
  ['2D / 3D', 'switches between the plan and the model'],
];

// How to use the lot directory, shown when the chapel on the roundabout is clicked.
export default function VisitorGuide({ onClose, onAction }) {
  const panel = useRef(null);

  useEffect(() => { panel.current?.focus(); }, []);

  useEffect(() => {
    const close = (event) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [onClose]);

  return (
    <section ref={panel} tabIndex={-1} aria-labelledby="visitor-guide-title"
      className="scroll-slim fixed inset-x-0 bottom-0 z-40 max-h-[60dvh] animate-rise overflow-y-auto rounded-t-[1.75rem] border border-line bg-white shadow-float outline-none lg:absolute lg:inset-x-auto lg:bottom-5 lg:right-5 lg:top-5 lg:max-h-none lg:w-[380px] lg:animate-slide-in lg:rounded-3xl">
      <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-line lg:hidden" aria-hidden="true" />
      <div className="relative overflow-hidden bg-canopy px-6 pb-6 pt-5 text-ivory lg:pt-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-brass/20 blur-2xl" />
        <div className="relative flex items-start justify-between gap-3">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-brass-light">Visitor guide</p>
          <button type="button" onClick={onClose} aria-label="Close visitor guide"
            className="-mr-2 -mt-1 grid h-10 w-10 place-items-center rounded-full text-ivory/70 transition hover:bg-white/10 hover:text-ivory">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="m4 4 8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
          </button>
        </div>
        <h2 id="visitor-guide-title" className="relative mt-2 font-display text-[2.1rem] font-medium leading-[1.05]">Welcome to the chapel</h2>
        <p className="relative mt-3 text-[0.9375rem] leading-relaxed text-ivory/75">
          The chapel stands on the roundabout, just inside the main gate. From here, every block and niche wall is a short walk away.</p>
      </div>

      <div className="px-6 py-6">
        <h3 className="text-sm font-semibold text-ink">How to find a lot or a loved one</h3>
        <ol className="mt-4 space-y-5">
          {STEPS.map((step, index) => (
            <li key={step.title} className="flex gap-4">
              <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brass-soft font-display text-base font-medium text-canopy">{index + 1}</span>
              <div className="min-w-0">
                <p className="font-semibold text-ink">{step.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted">{step.body}</p>
                {step.action && <button type="button" onClick={() => onAction(step.action)}
                  className="mt-2.5 inline-flex min-h-9 items-center gap-1.5 rounded-lg text-sm font-semibold text-forest underline-offset-4 hover:underline">
                  {step.label}
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
                </button>}
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-7 rounded-2xl bg-paper p-4">
          <h3 className="text-sm font-semibold text-ink">Moving around the map</h3>
          <dl className="mt-3 space-y-2 text-sm">
            {TIPS.map(([key, text]) => (
              <div key={key} className="flex gap-3">
                <dt className="w-[5.5rem] shrink-0 font-semibold text-canopy">{key}</dt>
                <dd className="text-muted">{text}</dd>
              </div>
            ))}
          </dl>
        </div>

        <button type="button" className="primary-button mt-6 w-full" onClick={() => onAction('person')}>
          Find a loved one
        </button>
      </div>
    </section>
  );
}
