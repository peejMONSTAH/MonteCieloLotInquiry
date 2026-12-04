export default function SiteHeader({ available }) {
  return (
    <header className="relative z-30 bg-canopy text-ivory">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-7">
        <a href="./" className="group flex items-center gap-3 rounded-lg">
          <span aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-xl bg-white/[0.06] ring-1 ring-inset ring-brass-light/40 transition group-hover:ring-brass-light/70">
            <svg width="20" height="20" viewBox="0 0 32 32" fill="none" strokeLinecap="round">
              <path d="M9 25V14a7 7 0 0 1 14 0v11M6 25.5h20" stroke="#c9a96e" strokeWidth="2" />
              <path d="M16 11.5v7M13 14.5h6" stroke="#fbfaf6" strokeWidth="1.8" />
            </svg>
          </span>
          <span className="leading-none">
            <span className="block text-[0.625rem] font-semibold uppercase tracking-[0.24em] text-brass-light">Memorial Park</span>
            <span className="mt-1 block font-display text-[1.375rem] font-semibold tracking-tight">Cemetery Lot Map</span>
          </span>
        </a>
        <div className="flex items-center gap-3 text-sm">
          {available > 0 && <span className="hidden items-center gap-2 text-ivory/75 md:inline-flex">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#87bfa7] opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#87bfa7]" />
            </span>
            <span><strong className="font-semibold tabular-nums text-ivory">{available.toLocaleString()}</strong> lots available</span>
          </span>}
          <span className="rounded-full border border-white/15 px-3 py-1 text-xs font-medium text-ivory/80">Demo data</span>
        </div>
      </div>
    </header>
  );
}
