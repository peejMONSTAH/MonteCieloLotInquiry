import { useState } from 'react';
import { STATUS } from '../constants';
import { nicheOf } from '../lib/apartment';

export default function SearchBox({ lots, onSelect, scope = 'all blocks' }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const normalized = query.trim().toUpperCase();
  const matches = normalized ? lots.filter((lot) => lot.id.toUpperCase().includes(normalized)) : [];

  function select(lot) {
    setQuery(lot.id);
    setOpen(false);
    onSelect(lot.id);
  }

  return (
    <form role="search" className="relative z-10 min-w-0" onSubmit={(event) => {
      event.preventDefault();
      if (matches.length) select(matches[0]);
    }} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
      onKeyDown={(event) => { if (event.key === 'Escape' && open) { event.preventDefault(); setOpen(false); } }}>
      <label htmlFor="lot-search" className="mb-2 block text-sm font-medium">Find a lot</label>
      <div className="relative">
        <svg aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
          <circle cx="9" cy="9" r="5.5" /><path d="m13.5 13.5 3 3" />
        </svg>
        <input id="lot-search" type="search" placeholder={`Lot ID in ${scope}, e.g. A1-01-03`} value={query}
          className="field w-full pl-10 pr-24" autoComplete="off" onFocus={() => setOpen(true)}
          onChange={(event) => { setQuery(event.target.value); setOpen(true); }} />
        <button className="absolute right-1.5 top-1/2 h-8 -translate-y-1/2 rounded-lg bg-canopy px-3.5 text-xs font-semibold text-ivory transition hover:bg-deep" type="submit">Search</button>
      </div>
      {open && normalized && (
        <ul aria-label="Search results" className="scroll-slim absolute inset-x-0 top-full mt-2 max-h-72 animate-fade overflow-y-auto rounded-2xl border border-line bg-white p-1.5 shadow-float">
          {matches.slice(0, 12).map((lot) => <li key={lot.id}>
            <button type="button" className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 text-left transition hover:bg-paper"
              onClick={() => select(lot)}>
              <span>
                <span className="block text-sm font-semibold">{lot.id}</span>
                <span className="block text-xs text-muted">Block {lot.section} · {nicheOf(lot) ? `${nicheOf(lot).faceName}, level ${nicheOf(lot).level}` : `Row ${lot.row}`}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium"
                style={{ color: STATUS[lot.status].text, backgroundColor: `${STATUS[lot.status].color}33` }}>
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: STATUS[lot.status].color }} />
                {STATUS[lot.status].short ?? STATUS[lot.status].label}
              </span>
            </button>
          </li>)}
          {!matches.length && <li className="px-3 py-3 text-sm text-muted">No matching lots.</li>}
        </ul>
      )}
    </form>
  );
}
