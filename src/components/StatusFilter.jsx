import { STATUS } from '../constants';

export default function StatusFilter({ statuses, filters, counts, onToggle }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-medium">Show on map</legend>
      <div className="flex flex-wrap gap-2">
        {statuses.map((key) => {
          const { label, color } = STATUS[key];
          const on = filters.has(key);
          return (
            <label key={key} className={`group inline-flex min-h-10 cursor-pointer select-none items-center gap-2 rounded-full border px-3.5 text-sm transition has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brass ${on ? 'border-canopy bg-canopy text-ivory shadow-soft' : 'border-line bg-white text-muted hover:border-[#d3ccbc]'}`}>
              <input type="checkbox" checked={on} onChange={() => onToggle(key)} className="sr-only" />
              <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ring-2 ${on ? 'ring-white/20' : 'ring-transparent opacity-60'}`} style={{ backgroundColor: color }} />
              <span className="font-medium">{label}</span>
              <span className={`tabular-nums ${on ? 'text-ivory/70' : 'text-muted/80'}`}>{counts[key]}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
