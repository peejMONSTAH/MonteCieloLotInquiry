import { useId, useMemo, useState } from 'react';
import { lifeYears, searchPeople } from '../lib/people';

function Highlight({ text, query }) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return text;
  const parts = text.split(/(\s+)/);
  return parts.map((part, i) => {
    const term = terms.find((t) => part.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').startsWith(t));
    return term ? <span key={i}><mark className="rounded-sm bg-brass-soft text-ink">{part.slice(0, term.length)}</mark>{part.slice(term.length)}</span> : part;
  });
}

export default function DeceasedSearch({ index, onSelect }) {
  const id = useId();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const matches = useMemo(() => searchPeople(index, query), [index, query]);
  const showList = open && query.trim().length > 0;

  function choose(person) {
    setQuery(person.name);
    setOpen(false);
    onSelect(person);
  }

  return (
    <form role="search" className="relative z-20 min-w-0" onSubmit={(event) => {
      event.preventDefault();
      if (matches[active]) choose(matches[active]);
    }} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <label htmlFor={`${id}-input`} className="mb-2 block text-sm font-medium">Name of your loved one</label>
      <div className="relative">
        <svg aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <circle cx="10" cy="7" r="3.5" /><path d="M3.5 17c.8-3.3 3.4-5 6.5-5s5.7 1.7 6.5 5" />
        </svg>
        <input id={`${id}-input`} type="search" placeholder="e.g. Maria Santos" value={query}
          className="field w-full pl-10 pr-24" autoComplete="off" spellCheck={false}
          role="combobox" aria-expanded={showList} aria-controls={`${id}-list`} aria-autocomplete="list"
          aria-activedescendant={showList && matches[active] ? `${id}-${active}` : undefined}
          onFocus={() => setOpen(true)}
          onChange={(event) => { setQuery(event.target.value); setActive(0); setOpen(true); }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              setOpen(true);
              const step = event.key === 'ArrowDown' ? 1 : -1;
              setActive((current) => (matches.length ? (current + step + matches.length) % matches.length : 0));
            } else if (event.key === 'Escape' && showList) {
              event.preventDefault();
              setOpen(false);
            }
          }} />
        <button className="absolute right-1.5 top-1/2 h-8 -translate-y-1/2 rounded-lg bg-canopy px-3.5 text-xs font-semibold text-ivory transition hover:bg-deep" type="submit">Find</button>
      </div>
      {showList && (
        <ul id={`${id}-list`} role="listbox" aria-label="Suggested names"
          className="scroll-slim absolute inset-x-0 top-full mt-2 max-h-80 animate-fade overflow-y-auto rounded-2xl border border-line bg-white p-1.5 shadow-float">
          {matches.map((person, i) => (
            <li key={person.key} id={`${id}-${i}`} role="option" aria-selected={i === active}
              onPointerDown={(event) => event.preventDefault()}
              onPointerEnter={() => setActive(i)}
              onClick={() => choose(person)}
              className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 ${i === active ? 'bg-paper' : ''}`}>
              <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-cream font-display text-base font-semibold text-canopy">
                {person.name.split(' ').at(-1)[0]}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold"><Highlight text={person.name} query={query} /></span>
                <span className="block text-xs text-muted">{lifeYears(person)} · Block {person.section} · Lot {person.lotId}</span>
              </span>
              <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" className="shrink-0 text-muted/60"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </li>
          ))}
          {!matches.length && <li className="px-3 py-3 text-sm text-muted">No one by that name is listed. Check the spelling or try a surname only.</li>}
        </ul>
      )}
    </form>
  );
}
