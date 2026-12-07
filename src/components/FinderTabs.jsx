import { useEffect, useRef, useState } from 'react';

// Switches between searching for a person and searching for a lot ID. A `request`
// ({ tab, at }) from elsewhere, such as the visitor guide, opens a tab and focuses its search box.
export default function FinderTabs({ people, lots, request }) {
  const [tab, setTab] = useState(request?.tab ?? 'people');
  const card = useRef(null);

  const pendingFocus = useRef(false);

  useEffect(() => {
    if (!request) return;
    pendingFocus.current = true;
    setTab(request.tab);
  }, [request]);

  // Runs after the requested tab has rendered, so the right search box gets focus.
  useEffect(() => {
    if (!pendingFocus.current || tab !== request?.tab) return;
    pendingFocus.current = false;
    card.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    card.current?.querySelector('[role="tabpanel"] input')?.focus({ preventScroll: true });
  }, [tab, request]);

  const tabs = { people: 'Loved one', lots: 'Lot ID' };
  return (
    <div ref={card} className="card p-4">
      <div role="tablist" aria-label="Search by" className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-paper p-1">
        {Object.entries(tabs).map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} id={`tab-${key}`} aria-controls={`panel-${key}`}
            onClick={() => setTab(key)}
            className={`min-h-9 rounded-lg text-sm font-medium transition ${tab === key ? 'bg-white text-canopy shadow-soft' : 'text-muted hover:text-ink'}`}>
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>{tab === 'people' ? people : lots}</div>
    </div>
  );
}
