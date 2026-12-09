import { Suspense, lazy, useMemo, useState } from 'react';
import { APARTMENT_BLOCKS, MAX_INTERMENTS, STATUS, WALL_FACES, capacityOf } from '../constants';
import { nicheOf } from '../lib/apartment';
import { currency } from '../lib/format';
import DeceasedSearch from './DeceasedSearch';
import MasterplanExplorer from './MasterplanExplorer';
import SearchBox from './SearchBox';

const ChapelPreview3D = lazy(() => import('./ChapelPreview3D'));

const CHAPTERS = [
  {
    id: 'search',
    num: '01',
    plate: 'PLATE 01 · WALKING WAYFINDING',
    title: 'A path from the main gate to their side',
    body: 'Enter any full or partial name to view life dates and exact resting coordinates. A continuous path unfolds from the entrance, counterclockwise around the chapel roundabout, directly to the plot.',
    image: '/intro/route-desktop.jpg',
    alt: 'Monte Cielo Lot Directory displaying walking directions from the Main Gate to Lot E1-07-01',
    cta: 'Search for a loved one',
    action: { type: 'finder', tab: 'people' },
  },
  {
    id: 'explore',
    num: '02',
    plate: 'PLATE 02 · SPATIAL INVENTORY',
    title: 'Every block, slab, and open space in 3D',
    body: 'Pan, tilt, and orbit across all twenty-eight blocks. Occupied lots bear headstones, selected plots rise beneath a brass beacon, and every available lot shows transparent PHP pricing.',
    image: '/intro/explore-lot.jpg',
    alt: '3D view of Block D1 with Lot D1-03-04 highlighted, showing price and inquiry options',
    cta: 'Open the 3D grounds',
    action: { type: 'directory' },
  },
  {
    id: 'niches',
    num: '03',
    plate: 'PLATE 03 · COLUMBARIUM ARCHITECTURE',
    title: 'Standing two-sided niche walls',
    body: 'Blocks N and P stand in full scale along the eastern avenue. Inspect niches directly in 3D or switch to the flat architectural elevation across four levels on the West and East faces.',
    image: '/intro/niche-wall.jpg',
    alt: '3D view of a standing Monte Cielo niche wall showing niche availability across four levels',
    cta: 'Inspect Block N niches',
    action: { type: 'block', section: 'N' },
  },
  {
    id: 'chapel',
    num: '04',
    plate: 'PLATE 04 · LANDMARK ORIENTATION',
    title: 'A welcoming guide at the roundabout',
    body: 'Click the entrance monument or the roundabout chapel inside the 3D grounds to view arrival etiquette, driving lanes, and immediate shortcuts to locate a family plot.',
    image: '/intro/chapel-guide.jpg',
    alt: '3D view of the Monte Cielo Chapel on the roundabout with the Visitor Guide open',
    cta: 'Visit the chapel in 3D',
    action: { type: 'landmark', kind: 'chapel' },
  },
];

const ARRIVAL_STEPS = [
  {
    step: '01',
    title: 'Enter via the right lane',
    body: 'Follow the lane marked ENTRANCE around the island and slow down beside the main guardhouse.',
  },
  {
    step: '02',
    title: 'Proceed to the chapel roundabout',
    body: 'Continue roughly 100 m along the tree-lined avenue, keeping right counterclockwise around the chapel plaza.',
  },
  {
    step: '03',
    title: 'Arrive at lawn blocks or niche walls',
    body: 'Lettered lawn blocks border both sides of the central avenue; columbarium walls N and P stand along the east.',
  },
  {
    step: '04',
    title: 'Depart by the exit lane',
    body: 'When leaving the sanctuary, follow the roundabout toward the lane marked EXIT ONLY.',
  },
];

const LOT_OFFERINGS = [
  {
    type: 'single',
    title: 'Single Lawn Lot',
    detail: `Up to ${MAX_INTERMENTS} interments · Compact turf plot`,
  },
  {
    type: 'double',
    title: 'Double Lawn Lot',
    detail: `Up to ${MAX_INTERMENTS} interments · Dual-width memorial`,
  },
  {
    type: 'family',
    title: 'Family Estate Lot',
    detail: `Up to ${MAX_INTERMENTS} interments · Generational plot`,
  },
];

function NicheElevationPreview({ lots, onSelectBlock }) {
  const [wallBlock, setWallBlock] = useState('N');
  const [face, setFace] = useState(0);

  const grid = useMemo(() => {
    const spec = APARTMENT_BLOCKS[wallBlock];
    if (!lots || !spec) return null;
    const cells = new Map();
    let available = 0;
    let total = 0;
    let minPrice = null;

    for (const lot of lots) {
      if (lot.section !== wallBlock) continue;
      const niche = nicheOf(lot);
      if (niche.face !== face) continue;
      total += 1;
      if (lot.status === 'available') {
        available += 1;
        if (lot.price !== null) minPrice = minPrice === null ? lot.price : Math.min(minPrice, lot.price);
      }
      cells.set(`${niche.level}-${niche.column}`, lot);
    }
    return { spec, cells, available, total, minPrice };
  }, [lots, wallBlock, face]);

  const levels = [4, 3, 2, 1];
  const columns = Array.from({ length: 12 }, (_, i) => (face === 0 ? i + 1 : 12 - i));

  return (
    <div className="flex flex-col justify-between rounded-3xl border border-canopy/15 bg-canopy p-6 text-ivory shadow-float sm:p-8">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-brass-light">
              Live architectural elevation
            </p>
            <h3 className="mt-1.5 font-display text-3xl font-medium">
              Block {wallBlock} · {WALL_FACES[face]}
            </h3>
          </div>
          <div className="flex flex-wrap gap-2">
            <div role="group" aria-label="Niche wall block" className="inline-flex rounded-xl border border-white/15 bg-deep/60 p-0.5 text-xs">
              {['N', 'P'].map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setWallBlock(code)}
                  aria-pressed={wallBlock === code}
                  className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                    wallBlock === code ? 'bg-ivory text-canopy' : 'text-ivory/75 hover:text-ivory'
                  }`}
                >
                  Block {code}
                </button>
              ))}
            </div>
            <div role="group" aria-label="Wall orientation" className="inline-flex rounded-xl border border-white/15 bg-deep/60 p-0.5 text-xs">
              {WALL_FACES.map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setFace(idx)}
                  aria-pressed={face === idx}
                  className={`rounded-lg px-3 py-1.5 font-medium transition ${
                    face === idx ? 'bg-brass text-deep' : 'text-ivory/75 hover:text-ivory'
                  }`}
                >
                  {label.replace(' face', '')}
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-ivory/75">
          Four-level double-sided columbarium walls along the eastern walk. Each niche holds 1 interment; live occupancy below reflects current records.
        </p>

        {/* Miniature architectural elevation matrix */}
        <div className="mt-6 rounded-2xl border border-white/10 bg-deep/75 p-4">
          <div className="mb-2 flex justify-between text-[0.65rem] font-medium uppercase tracking-[0.16em] text-ivory/50">
            <span>{face === 0 ? '← North' : '← South'}</span>
            <span>{face === 0 ? 'South →' : 'North →'}</span>
          </div>
          <div className="space-y-1.5">
            {levels.map((level) => (
              <div key={level} className="grid grid-cols-[1.5rem_repeat(12,minmax(0,1fr))] items-center gap-1.5">
                <span className="text-[0.6875rem] font-medium tabular-nums text-ivory/55">L{level}</span>
                {columns.map((col) => {
                  const lot = grid?.cells.get(`${level}-${col}`);
                  const color = lot ? STATUS[lot.status]?.color : '#28453d';
                  return (
                    <span
                      key={col}
                      title={lot ? `${lot.id} · ${STATUS[lot.status].label}` : `L${level} C${col}`}
                      className="h-5 rounded-[3px] transition-opacity hover:opacity-100"
                      style={{
                        backgroundColor: color,
                        opacity: lot?.status === 'available' ? 0.92 : 0.48,
                      }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs text-ivory/70">
            <div className="flex flex-wrap items-center gap-4">
              {['available', 'reserved', 'occupied'].map((status) => (
                <span key={status} className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: STATUS[status].color }} />
                  {STATUS[status].label}
                </span>
              ))}
            </div>
            {grid && (
              <span className="font-medium tabular-nums text-brass-light">
                {grid.available} of {grid.total} niches open on this face
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5">
        <div>
          <p className="text-xs text-ivory/60">Niches listed from</p>
          <p className="font-display text-2xl font-medium tabular-nums">
            {grid?.minPrice !== null && grid?.minPrice !== undefined ? currency.format(grid.minPrice) : 'View wall'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSelectBlock(wallBlock)}
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brass px-5 py-2.5 text-sm font-semibold text-deep transition hover:bg-brass-light"
        >
          Open Block {wallBlock} Elevation →
        </button>
      </div>
    </div>
  );
}

function InquiryLedger() {
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <div role="status" className="animate-fade rounded-3xl border border-line bg-white p-8 shadow-soft sm:p-10">
        <p className="eyebrow">Inquiry recorded</p>
        <h3 className="mt-2 font-display text-3xl font-medium text-canopy">We have noted your request</h3>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Thank you for your interest in Monte Cielo Eternal Gardens. In this prototype, inquiry details are recorded locally in the browser console.
        </p>
        <button type="button" onClick={() => setSent(false)} className="secondary-button mt-6">
          Submit another inquiry
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        console.info('Park inquiry', Object.fromEntries(new FormData(event.currentTarget)));
        setSent(true);
      }}
      className="rounded-3xl border border-line bg-white p-6 shadow-soft sm:p-9"
    >
      <p className="eyebrow">Private consultation</p>
      <h3 className="mt-1.5 font-display text-3xl font-medium text-canopy">Arrange a grounds visit</h3>
      <p className="mt-2 text-sm text-muted">
        Demo inquiry ledger—enter sample details or select any available lot inside the 3D directory.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-ink">
          Full name
          <input name="name" className="field mt-1.5 w-full" placeholder="e.g. Elena Santos" required maxLength={100} autoComplete="name" />
        </label>
        <label className="block text-sm font-medium text-ink">
          Email or phone
          <input name="contact" className="field mt-1.5 w-full" placeholder="e.g. 0917 000 0000" required maxLength={150} />
        </label>
      </div>
      <label className="mt-4 block text-sm font-medium text-ink">
        Notes or preferred section
        <textarea
          name="message"
          rows={3}
          required
          maxLength={1500}
          className="field mt-1.5 w-full resize-none"
          defaultValue="I would like to schedule a visit or inquire about available lawn lots and niche walls."
        />
      </label>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <span className="text-xs text-muted">Submissions log locally in demo mode</span>
        <button type="submit" className="primary-button">Send inquiry</button>
      </div>
    </form>
  );
}

export default function IntroPage({
  lots,
  blocks,
  totals,
  people,
  onOpenDirectory,
  onSelectPerson,
  onSelectLot,
  onSelectBlock,
  onOpenLandmark,
  onOpenFinder,
}) {
  const [heroTab, setHeroTab] = useState('people');
  const [activeChapter, setActiveChapter] = useState(CHAPTERS[0].id);

  const metrics = useMemo(() => {
    if (!lots) return null;
    const totalLots = lots.length;
    const availableLots = totals?.available ?? 0;
    const totalSpaces = lots.reduce((sum, lot) => sum + capacityOf(lot.section), 0);
    const openPrices = lots
      .filter((lot) => lot.status === 'available' && lot.price !== null)
      .map((lot) => lot.price);
    const minPrice = openPrices.length ? Math.min(...openPrices) : null;

    const offerings = LOT_OFFERINGS.map((item) => {
      const matching = lots.filter((lot) => !APARTMENT_BLOCKS[lot.section] && lot.type === item.type);
      const open = matching.filter((lot) => lot.status === 'available');
      const prices = open.map((lot) => lot.price).filter((p) => p !== null);
      return {
        ...item,
        available: open.length,
        total: matching.length,
        from: prices.length ? Math.min(...prices) : null,
      };
    });

    return { totalLots, availableLots, totalSpaces, minPrice, offerings };
  }, [lots, totals]);

  const chapter = CHAPTERS.find((c) => c.id === activeChapter) ?? CHAPTERS[0];

  function triggerChapter(action) {
    if (action.type === 'finder') onOpenFinder(action.tab);
    else if (action.type === 'block') onSelectBlock(action.section);
    else if (action.type === 'landmark') onOpenLandmark(action.kind);
    else onOpenDirectory();
  }

  return (
    <div className="min-h-dvh bg-paper text-ink">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-deep/90 text-ivory backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-6 px-4 sm:px-8">
          <a href="#top" className="group flex items-center gap-3 rounded-lg">
            <img src="/brand/monte-cielo-logo.png" alt="" width="240" height="112" className="h-9 w-auto transition group-hover:brightness-110" />
            <span className="leading-none">
              <span className="block font-display text-[1.35rem] font-normal leading-none">Monte Cielo</span>
              <span className="mt-1 block text-[0.6rem] font-semibold uppercase tracking-[0.34em] text-brass-light">
                Eternal Gardens
              </span>
            </span>
          </a>

          <nav aria-label="Primary" className="hidden items-center gap-8 text-[0.875rem] font-medium text-ivory/75 md:flex">
            <a href="#masterplan" className="transition hover:text-ivory">Masterplan</a>
            <a href="#directory" className="transition hover:text-ivory">Directory</a>
            <a href="#offerings" className="transition hover:text-ivory">Memorials</a>
            <a href="#arrival" className="transition hover:text-ivory">Visiting</a>
          </nav>

          <div className="flex items-center gap-4">
            {metrics?.availableLots > 0 && (
              <span className="hidden items-center gap-2 text-xs text-ivory/70 lg:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-[#87bfa7]" />
                <span className="tabular-nums">{metrics.availableLots.toLocaleString()} available</span>
              </span>
            )}
            <button
              type="button"
              onClick={onOpenDirectory}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-ivory px-4 py-2 text-sm font-semibold text-canopy transition hover:bg-brass-soft active:translate-y-px"
            >
              Open 3D Directory
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Act I — Sanctuary Hero with Live Interactive 3D Chapel */}
        <section className="relative overflow-x-clip bg-deep text-ivory">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
            style={{
              background: 'radial-gradient(ellipse 70% 65% at 75% 35%, rgba(31,74,63,0.45), transparent 70%), radial-gradient(ellipse 45% 50% at 15% 80%, rgba(168,132,75,0.14), transparent 70%)',
            }}
          />

          <div className="relative mx-auto grid max-w-[1380px] items-center gap-12 px-4 pb-16 pt-10 sm:px-8 sm:pb-24 sm:pt-14 lg:grid-cols-12 lg:gap-10 lg:py-20">
            <div className="relative z-20 lg:col-span-5">
              <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.24em] text-brass-light">
                General Santos City · Memorial Sanctuary
              </p>
              <h1 className="mt-5 font-display text-[2.75rem] font-normal leading-[0.98] tracking-[-0.02em] sm:text-[3.75rem] xl:text-[4.35rem]">
                Every visit begins with a <em className="font-normal italic text-[#edd3a1]">name</em>.
              </h1>
              <p className="mt-6 max-w-lg text-[1.025rem] leading-[1.68] text-ivory/75">
                Monte Cielo Eternal Gardens brings serene landscaped avenues, a roundabout chapel, and a living 3D lot directory into one quiet experience—guiding every visitor from the main gate to the exact resting place.
              </p>

              {/* Embedded Quick-Find Architectural Tablet */}
              <div className="mt-8 rounded-2xl border border-white/15 bg-ivory p-4 text-ink shadow-float">
                <div role="tablist" aria-label="Quick directory lookup" className="mb-3 grid grid-cols-2 gap-1 rounded-xl bg-paper p-1">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={heroTab === 'people'}
                    onClick={() => setHeroTab('people')}
                    className={`min-h-9 rounded-lg text-sm font-medium transition ${
                      heroTab === 'people' ? 'bg-white text-canopy shadow-soft' : 'text-muted hover:text-ink'
                    }`}
                  >
                    Find a loved one
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={heroTab === 'lots'}
                    onClick={() => setHeroTab('lots')}
                    className={`min-h-9 rounded-lg text-sm font-medium transition ${
                      heroTab === 'lots' ? 'bg-white text-canopy shadow-soft' : 'text-muted hover:text-ink'
                    }`}
                  >
                    Search by lot ID
                  </button>
                </div>

                {!lots ? (
                  <div className="h-[74px] animate-pulse rounded-xl bg-cream" aria-label="Loading search directory" />
                ) : heroTab === 'people' ? (
                  <DeceasedSearch index={people} onSelect={onSelectPerson} />
                ) : (
                  <SearchBox lots={lots} onSelect={onSelectLot} scope="all blocks" />
                )}
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-5 text-sm">
                <button
                  type="button"
                  onClick={onOpenDirectory}
                  className="font-semibold text-brass-light underline-offset-4 transition hover:text-ivory hover:underline"
                >
                  Enter 3D Grounds →
                </button>
                <a href="#masterplan" className="text-ivory/75 underline-offset-4 transition hover:text-ivory hover:underline">
                  Inspect 28-block plan
                </a>
                <span className="text-xs text-ivory/45">Demo dataset</span>
              </div>
            </div>

            <div className="lg:col-span-7">
              <Suspense
                fallback={(
                  <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl border border-white/15 bg-canopy lg:aspect-[5/4]">
                    <img src="/intro/chapel.jpg" alt="Monte Cielo Chapel" className="h-full w-full object-cover" />
                  </div>
                )}
              >
                <ChapelPreview3D onOpenChapel={() => onOpenLandmark('chapel')} />
              </Suspense>
            </div>
          </div>
        </section>

        {/* Act II — Hairline Architectural Ledger */}
        <section aria-label="Grounds summary" className="border-b border-line bg-ivory">
          <div className="mx-auto grid max-w-[1380px] grid-cols-2 divide-x divide-y divide-line sm:grid-cols-4 sm:divide-y-0">
            {[
              {
                eyebrow: 'Mapped inventory',
                value: metrics ? metrics.totalLots.toLocaleString() : '2,688',
                note: metrics ? `${metrics.totalSpaces.toLocaleString()} total interment spaces` : 'Lawn & columbarium lots',
              },
              {
                eyebrow: 'Available today',
                value: metrics ? metrics.availableLots.toLocaleString() : '—',
                note: 'Open for family selection',
              },
              {
                eyebrow: 'Sanctuary layout',
                value: `${blocks?.length || 28} blocks`,
                note: '26 lawn blocks · 2 niche walls',
              },
              {
                eyebrow: 'Lots starting from',
                value: metrics?.minPrice !== null && metrics?.minPrice !== undefined ? currency.format(metrics.minPrice) : '₱45,000',
                note: 'Illustrative sample pricing',
              },
            ].map((item) => (
              <div key={item.eyebrow} className="px-5 py-7 sm:px-8 sm:py-9">
                <p className="eyebrow">{item.eyebrow}</p>
                <p className="mt-2 font-display text-3xl font-medium tabular-nums text-canopy sm:text-4xl">{item.value}</p>
                <p className="mt-1 text-xs text-muted sm:text-sm">{item.note}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Act III — Interactive 28-Block Park Masterplan */}
        <section id="masterplan" className="mx-auto max-w-[1380px] px-4 py-20 sm:px-8 sm:py-28">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="eyebrow">Interactive masterplan</p>
              <h2 className="mt-2.5 font-display text-4xl font-medium leading-[1.06] text-canopy sm:text-5xl">
                Orient yourself across all twenty-eight blocks
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-muted sm:text-base">
              Hover or select any section on the grounds blueprint to inspect live availability, remaining interment capacity, and starting PHP pricing before entering 3D.
            </p>
          </div>

          <MasterplanExplorer lots={lots} onSelectBlock={onSelectBlock} onOpenLandmark={onOpenLandmark} />
        </section>

        {/* Act IV — Four Architectural Chapters (Gallery Exhibition, No Fake Browser Chrome) */}
        <section id="directory" className="border-y border-line bg-white py-20 sm:py-28">
          <div className="mx-auto max-w-[1380px] px-4 sm:px-8">
            <div className="max-w-2xl">
              <p className="eyebrow">Inside the directory</p>
              <h2 className="mt-2.5 font-display text-4xl font-medium leading-[1.06] text-canopy sm:text-5xl">
                Designed so no family walks uncertain
              </h2>
            </div>

            <div className="mt-12 grid items-start gap-10 lg:grid-cols-12">
              <div role="tablist" aria-label="Directory chapters" className="divide-y divide-line border-y border-line lg:col-span-5">
                {CHAPTERS.map((item) => {
                  const selected = item.id === chapter.id;
                  return (
                    <div key={item.id} className="py-5">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setActiveChapter(item.id)}
                        className={`flex w-full items-baseline gap-5 text-left transition ${
                          selected ? 'opacity-100' : 'opacity-65 hover:opacity-100'
                        }`}
                      >
                        <span className={`font-display text-2xl tabular-nums transition ${selected ? 'text-brass' : 'text-muted'}`}>
                          {item.num}
                        </span>
                        <span className="font-display text-2xl font-medium text-canopy">{item.title}</span>
                      </button>
                      {selected && (
                        <div className="animate-fade pl-11 pt-2.5">
                          <p className="text-sm leading-relaxed text-muted">{item.body}</p>
                          <button
                            type="button"
                            onClick={() => triggerChapter(item.action)}
                            className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-forest underline-offset-4 hover:underline"
                          >
                            {item.cta} →
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="lg:col-span-7">
                <figure className="overflow-hidden rounded-3xl border border-line bg-paper shadow-soft">
                  <div className="aspect-[16/10] overflow-hidden bg-lawn">
                    <img
                      key={chapter.id}
                      src={chapter.image}
                      alt={chapter.alt}
                      className="h-full w-full animate-fade object-cover"
                    />
                  </div>
                  <figcaption className="flex flex-wrap items-center justify-between gap-4 border-t border-line bg-ivory px-6 py-4">
                    <div>
                      <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-brass">{chapter.plate}</p>
                      <p className="mt-0.5 text-sm font-medium text-ink">{chapter.title}</p>
                    </div>
                    <button type="button" onClick={() => triggerChapter(chapter.action)} className="primary-button">
                      {chapter.cta}
                    </button>
                  </figcaption>
                </figure>
              </div>
            </div>
          </div>
        </section>

        {/* Act V — Memorial Offerings Ledger & Live Niche Wall Elevation */}
        <section id="offerings" className="mx-auto max-w-[1380px] px-4 py-20 sm:px-8 sm:py-28">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-stretch">
            <div className="flex flex-col justify-between lg:col-span-5">
              <div>
                <p className="eyebrow">Memorial offerings</p>
                <h2 className="mt-2.5 font-display text-4xl font-medium leading-[1.06] text-canopy">
                  Lawn plots &amp; columbarium niches
                </h2>
                <p className="mt-4 text-base leading-relaxed text-muted">
                  Whether selecting a serene turf lot beneath mature trees or a sheltered niche along the eastern wall, every space lists real-time availability and transparent pricing.
                </p>

                <div className="mt-8 divide-y divide-line border-y border-line">
                  {(metrics?.offerings ?? LOT_OFFERINGS.map((o) => ({ ...o, available: null, total: null, from: null }))).map((item) => (
                    <div key={item.type} className="flex items-center justify-between gap-4 py-5">
                      <div>
                        <h3 className="font-display text-2xl font-medium text-canopy">{item.title}</h3>
                        <p className="mt-1 text-xs text-muted">{item.detail}</p>
                        {item.available !== null && (
                          <p className="mt-1.5 text-xs font-semibold text-forest tabular-nums">
                            {item.available.toLocaleString()} of {item.total.toLocaleString()} open
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-[0.6875rem] uppercase tracking-[0.14em] text-muted">From</p>
                        <p className="font-display text-2xl font-medium tabular-nums text-ink">
                          {item.from !== null ? currency.format(item.from) : '—'}
                        </p>
                        <button
                          type="button"
                          onClick={() => onOpenFinder('lots')}
                          className="mt-1 text-xs font-semibold text-forest underline-offset-4 hover:underline"
                        >
                          Search lots →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-8 flex items-center gap-4 rounded-2xl border border-line bg-white p-4">
                <img src="/intro/aerial.jpg" alt="Aerial 3D view of the Monte Cielo grounds" className="h-16 w-24 shrink-0 rounded-xl object-cover" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-canopy">Compare every block side by side</p>
                  <button type="button" onClick={onOpenDirectory} className="mt-1 text-xs font-semibold text-forest underline-offset-4 hover:underline">
                    Launch full 3D directory →
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <NicheElevationPreview lots={lots} onSelectBlock={onSelectBlock} />
            </div>
          </div>
        </section>

        {/* Act VI — Mobile Companion & Arriving at the Grounds */}
        <section id="arrival" className="border-t border-line bg-deep text-ivory">
          <div className="mx-auto grid max-w-[1380px] items-center gap-12 px-4 py-20 sm:px-8 lg:grid-cols-12 lg:py-24">
            <div className="flex justify-center lg:col-span-5">
              <div className="w-[260px] rounded-[2.6rem] border-[6px] border-[#071411] bg-[#071411] p-1.5 shadow-float sm:w-[290px]">
                <img
                  src="/intro/mobile-route.png"
                  alt="Mobile walking route on Monte Cielo Lot Directory"
                  className="w-full rounded-[2.1rem] object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7">
              <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.22em] text-brass-light">
                On-site arrival · General Santos City
              </p>
              <h2 className="mt-3 font-display text-4xl font-medium leading-tight sm:text-5xl">
                Guidance in your pocket, from the gate inward
              </h2>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-ivory/75">
                Open the directory right at the main entrance. Follow walking distances, step-by-step turns, or eye-level Street View at your own pace.
              </p>

              <ol className="mt-10 grid gap-6 sm:grid-cols-2">
                {ARRIVAL_STEPS.map((item) => (
                  <li key={item.step} className="border-t border-white/15 pt-4">
                    <span className="font-display text-xl text-brass-light">{item.step}</span>
                    <h3 className="mt-1 font-semibold text-ivory">{item.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ivory/70">{item.body}</p>
                  </li>
                ))}
              </ol>

              <div className="mt-10 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onOpenFinder('people')}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brass px-5 py-2.5 text-sm font-semibold text-deep transition hover:bg-brass-light"
                >
                  Find a loved one
                </button>
                <button
                  type="button"
                  onClick={() => onOpenLandmark('entrance')}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/25 px-5 py-2.5 text-sm font-semibold text-ivory transition hover:bg-white/10"
                >
                  Open Gate Guide in 3D
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Act VII — Private Consultation & Inquiry */}
        <section id="inquire" className="mx-auto max-w-[1380px] px-4 py-20 sm:px-8 sm:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="eyebrow">Monte Cielo Eternal Gardens</p>
              <h2 className="mt-2.5 font-display text-4xl font-medium leading-[1.06] text-canopy">
                Plan quietly, at your own pace
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted">
                Browse any available plot in 3D, review interment capacity and listed PHP pricing, or leave a note for our grounds team.
              </p>
              <button type="button" onClick={onOpenDirectory} className="secondary-button mt-7">
                Open 3D Lot Directory →
              </button>
            </div>
            <div className="lg:col-span-7">
              <InquiryLedger />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-deep text-ivory">
        <div className="mx-auto flex max-w-[1380px] flex-col justify-between gap-6 px-4 py-10 sm:px-8 md:flex-row md:items-center">
          <div className="flex items-center gap-3">
            <img src="/brand/monte-cielo-logo.png" alt="" width="240" height="112" className="h-9 w-auto" />
            <div>
              <p className="font-display text-lg font-medium text-ivory">Monte Cielo Eternal Gardens</p>
              <p className="text-xs text-ivory/60">General Santos City · Interactive Lot Directory Prototype (Demo data)</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-ivory/75">
            <button type="button" onClick={onOpenDirectory} className="transition hover:text-ivory">3D Directory</button>
            <button type="button" onClick={() => onOpenFinder('people')} className="transition hover:text-ivory">Loved-One Search</button>
            <button type="button" onClick={() => onSelectBlock('N')} className="transition hover:text-ivory">Niche Walls</button>
            <a href="?admin=1" className="text-ivory/45 transition hover:text-ivory/80">Admin Tracing</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
