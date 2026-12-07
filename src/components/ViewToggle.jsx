// Switches the map between the flat plan and the 3D model.
export default function ViewToggle({ view, onChange }) {
  return (
    <div role="radiogroup" aria-label="Map view" className="glass flex gap-1 rounded-xl p-1">
      {[['2d', '2D'], ['3d', '3D']].map(([value, label]) => (
        <button key={value} type="button" role="radio" aria-checked={view === value} onClick={() => onChange(value)}
          className={`h-9 min-w-[42px] rounded-lg px-2.5 text-sm font-semibold transition ${view === value ? 'bg-canopy text-ivory shadow-soft' : 'text-muted hover:text-ink'}`}>
          {label}
        </button>
      ))}
    </div>
  );
}
