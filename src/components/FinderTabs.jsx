import { useState } from 'react';

// Switches between searching for a person and searching for a lot ID.
export default function FinderTabs({ people, lots }) {
  const [tab, setTab] = useState('people');
  const tabs = { people: 'Loved one', lots: 'Lot ID' };
  return (
    <div className="card p-4">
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
