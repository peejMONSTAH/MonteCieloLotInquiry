export default function SiteHeader({ available, onHome }) {
  return (
    <header className="relative z-30 bg-canopy text-ivory">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-7">
        <div className="flex items-center gap-3">
          <a
            href="./"
            aria-label="Monte Cielo Eternal Gardens, home"
            onClick={(event) => {
              if (!onHome) return;
              event.preventDefault();
              onHome();
            }}
            className="group flex items-center gap-3 rounded-lg"
          >
            <img src="/brand/monte-cielo-logo.png" alt="" width="240" height="112"
              className="h-9 w-auto transition group-hover:brightness-110 sm:h-10" />
            <span className="leading-none">
              <span className="block font-display text-[1.4rem] font-normal leading-none">Monte Cielo</span>
              <span className="mt-1 block text-[0.625rem] font-semibold uppercase tracking-[0.32em] text-brass-light">Eternal Gardens</span>
            </span>
            <span aria-hidden="true" className="ml-1 hidden h-7 w-px bg-white/15 sm:block" />
            <span className="hidden text-sm text-ivory/70 sm:block">Lot directory</span>
          </a>
        </div>
        <div className="flex items-center gap-3 text-sm">
          {available > 0 && <span className="hidden items-center gap-2 text-ivory/75 md:inline-flex">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#87bfa7] opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#87bfa7]" />
            </span>
            <span><strong className="font-semibold tabular-nums text-ivory">{available.toLocaleString()}</strong> lots available</span>
          </span>}
          {onHome && (
            <button
              type="button"
              onClick={onHome}
              className="rounded-lg px-2.5 py-1 text-xs font-medium text-ivory/80 transition hover:bg-white/10 hover:text-ivory"
            >
              Overview
            </button>
          )}
          <span className="rounded-full border border-white/15 px-3 py-1 text-xs font-medium text-ivory/80">Demo data</span>
        </div>
      </div>
    </header>
  );
}
