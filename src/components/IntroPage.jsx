import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { APARTMENT_BLOCKS, MAX_INTERMENTS, STATUS, WALL_FACES, capacityOf } from '../constants';
import { nicheOf } from '../lib/apartment';
import { currency } from '../lib/format';
import DeceasedSearch from './DeceasedSearch';
import MasterplanExplorer from './MasterplanExplorer';
import SearchBox from './SearchBox';
import Preloader from './intro/Preloader';
import {
  CountUp,
  MagneticButton,
  Particles,
  Reveal,
  RevealHeading,
  ScrollProgressBar,
  SplitWords,
  useActiveSection,
  useHeaderState,
  useInView,
  usePrefersReducedMotion,
  useScrollProgress,
  useSpotlight,
  useTilt,
} from './intro/motion';
import './intro/motion.css';

const ChapelPreview3D = lazy(() => import('./ChapelPreview3D'));

const INTRO_SEEN_KEY = 'mc-intro-seen';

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

const CINE_WORDS = 'Twenty-eight blocks. Tree-lined avenues. A chapel at the heart of it all — and every resting place, mapped.'.split(' ');
const MARQUEE_WORDS = ['Remembrance', 'Serenity', 'Legacy', 'Sanctuary', 'Grace', 'Heritage'];
const NAV = [
  { id: 'masterplan', label: 'Masterplan' },
  { id: 'directory', label: 'Directory' },
  { id: 'offerings', label: 'Memorials' },
  { id: 'arrival', label: 'Visiting' },
];

function Arrow({ className = '' }) {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`btn-arrow ${className}`}>
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

function NicheElevationPreview({ lots, onSelectBlock }) {
  const [wallBlock, setWallBlock] = useState('N');
  const [face, setFace] = useState(0);
  const matrixRef = useRef(null);
  const matrixInView = useInView(matrixRef);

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
    <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-canopy/15 bg-canopy p-6 text-ivory shadow-float grain sm:p-8">
      <div aria-hidden="true" className="aurora aurora-c opacity-60" />
      <div className="relative">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-brass-light">
              Live architectural elevation
            </p>
            <h3 key={`${wallBlock}-${face}`} className="mt-1.5 animate-rise font-display text-3xl font-medium">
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
                  className={`rounded-lg px-3 py-1.5 font-semibold transition duration-300 ${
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
                  className={`rounded-lg px-3 py-1.5 font-medium transition duration-300 ${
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
        <div ref={matrixRef} className={`mt-6 rounded-2xl border border-white/10 bg-deep/75 p-4 ${matrixInView ? 'is-in' : ''}`}>
          <div className="mb-2 flex justify-between text-[0.65rem] font-medium uppercase tracking-[0.16em] text-ivory/50">
            <span>{face === 0 ? '← North' : '← South'}</span>
            <span>{face === 0 ? 'South →' : 'North →'}</span>
          </div>
          <div key={`${wallBlock}-${face}`} className="space-y-1.5">
            {levels.map((level, row) => (
              <div key={level} className="grid grid-cols-[1.5rem_repeat(12,minmax(0,1fr))] items-center gap-1.5">
                <span className="text-[0.6875rem] font-medium tabular-nums text-ivory/55">L{level}</span>
                {columns.map((col, idx) => {
                  const lot = grid?.cells.get(`${level}-${col}`);
                  const color = lot ? STATUS[lot.status]?.color : '#28453d';
                  return (
                    <span
                      key={col}
                      title={lot ? `${lot.id} · ${STATUS[lot.status].label}` : `L${level} C${col}`}
                      className="niche-cell h-5 rounded-[3px] transition duration-300 hover:-translate-y-0.5 hover:!opacity-100"
                      style={{
                        backgroundColor: color,
                        opacity: lot?.status === 'available' ? 0.92 : 0.48,
                        animationDelay: `${row * 70 + idx * 32}ms`,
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

      <div className="relative mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5">
        <div>
          <p className="text-xs text-ivory/60">Niches listed from</p>
          <p className="font-display text-2xl font-medium tabular-nums">
            {grid?.minPrice !== null && grid?.minPrice !== undefined ? currency.format(grid.minPrice) : 'View wall'}
          </p>
        </div>
        <MagneticButton
          onClick={() => onSelectBlock(wallBlock)}
          className="btn-shine group inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brass px-5 py-2.5 text-sm font-semibold text-deep hover:bg-brass-light"
        >
          Open Block {wallBlock} Elevation <Arrow />
        </MagneticButton>
      </div>
    </div>
  );
}

function InquiryLedger() {
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <div role="status" className="animate-rise rounded-3xl border border-line bg-white p-8 shadow-soft sm:p-10">
        <svg aria-hidden="true" width="56" height="56" viewBox="0 0 56 56" fill="none" className="text-forest">
          <circle className="tick-circle" cx="28" cy="28" r="25" stroke="currentColor" strokeWidth="2" />
          <path className="tick-mark" d="M18 29l7 7 13-15" stroke="#a8844b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <p className="eyebrow mt-5">Inquiry recorded</p>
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
      className="rounded-3xl border border-line bg-white p-6 shadow-soft transition duration-500 focus-within:shadow-float sm:p-9"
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
        <button type="submit" className="primary-button btn-shine group">Send inquiry <Arrow /></button>
      </div>
    </form>
  );
}

/* A pinned, scroll-scrubbed reveal of the aerial view: the frame opens to full bleed
   while the statement lights up word by word. */
function CinematicAerial({ reduced, onOpenDirectory }) {
  const ref = useRef(null);
  useScrollProgress(ref, {
    mode: 'pin',
    disabled: reduced,
    onProgress: (p, el) => {
      const e = Math.min(1, p / 0.42);
      el.style.setProperty('--e', (1 - (1 - e) ** 3).toFixed(4));
      el.style.setProperty('--t', Math.min(1, Math.max(0, (p - 0.28) / 0.62)).toFixed(4));
    },
  });

  return (
    <section ref={ref} aria-label="The grounds" className={`cine relative bg-paper ${reduced ? '' : 'h-[230vh] lg:h-[280vh]'}`}>
      <div className={`${reduced ? 'relative' : 'sticky top-0'} h-dvh min-h-[560px] overflow-hidden`}>
        <div className="cine-frame absolute inset-0 overflow-hidden bg-deep">
          <img src="/intro/aerial.jpg" alt="" className="cine-img h-full w-full object-cover" />
          <div className="cine-shade absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(10,26,22,0.72),rgba(10,26,22,0.95))]" />
        </div>

        <p className="cine-label absolute inset-x-0 top-[9%] text-center text-[0.6875rem] font-semibold uppercase tracking-[0.3em] text-brass">
          Scroll · The grounds from above
        </p>

        <div className="relative z-10 mx-auto flex h-full max-w-5xl flex-col items-center justify-center px-6 text-center text-ivory">
          <p className="cine-tail-eyebrow mb-6 text-[0.6875rem] font-semibold uppercase tracking-[0.3em] text-brass-light/90">
            Monte Cielo · Aerial plan
          </p>
          <p className="font-display text-[2.1rem] font-normal leading-[1.12] tracking-[-0.02em] sm:text-5xl lg:text-[4.25rem]">
            {CINE_WORDS.map((word, i) => (
              <span key={i}>
                <span
                  className={`cine-word inline-block ${word === 'chapel' || word === 'mapped.' ? 'italic text-[#edd3a1]' : ''}`}
                  style={{ '--w': (i / CINE_WORDS.length).toFixed(3) }}
                >
                  {word}
                </span>{' '}
              </span>
            ))}
          </p>
          <div className="cine-tail mt-10 flex flex-col items-center gap-5">
            <p className="text-sm tracking-wide text-ivory/70">26 lawn blocks · 2 columbarium walls · 1 roundabout chapel</p>
            <MagneticButton
              onClick={onOpenDirectory}
              className="btn-shine group inline-flex min-h-12 items-center gap-2.5 rounded-full bg-ivory px-6 py-3 text-sm font-semibold text-canopy hover:bg-brass-soft"
            >
              Fly into the 3D grounds <Arrow />
            </MagneticButton>
          </div>
        </div>
      </div>
    </section>
  );
}

function MarqueeBand() {
  const row = [...MARQUEE_WORDS, ...MARQUEE_WORDS];
  return (
    <section aria-hidden="true" className="marquee-wrap relative overflow-hidden border-y border-line bg-ivory py-10 sm:py-14">
      <div className="marquee">
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0 items-center">
            {row.map((word, i) => (
              <span key={`${copy}-${i}`} className="flex items-center">
                <span className={`px-8 font-display text-6xl leading-none tracking-[-0.03em] text-canopy sm:text-8xl ${i % 2 ? 'italic text-brass' : ''}`}>
                  {word}
                </span>
                <span className="text-2xl text-brass-light">✦</span>
              </span>
            ))}
          </div>
        ))}
      </div>
      <div className="marquee is-reverse mt-6">
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0 items-center">
            {row.map((word, i) => (
              <span key={`${copy}-${i}`} className="px-6 text-xs font-semibold uppercase tracking-[0.4em] text-muted/80">
                {word} · General Santos City
              </span>
            ))}
          </div>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-ivory to-transparent sm:w-48" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-ivory to-transparent sm:w-48" />
    </section>
  );
}

function ChapterGallery({ reduced, onTrigger }) {
  const [active, setActive] = useState(0);
  const [previous, setPrevious] = useState(null);
  const [hovering, setHovering] = useState(false);
  const [userPicked, setUserPicked] = useState(false);
  const sectionRef = useRef(null);
  const inView = useInView(sectionRef, { once: false, rootMargin: '0px' });
  const tiltRef = useTilt(4);
  const chapter = CHAPTERS[active];
  const autoplay = !reduced && !userPicked;
  const running = autoplay && inView && !hovering;

  useEffect(() => {
    for (const item of CHAPTERS) {
      const img = new Image();
      img.src = item.image;
    }
  }, []);

  function go(index, fromUser) {
    if (index === active) return;
    if (fromUser) setUserPicked(true);
    setPrevious(active);
    setActive(index);
  }

  return (
    <div ref={sectionRef} className="mt-14 grid items-start gap-10 lg:grid-cols-12 lg:gap-14">
      <div role="tablist" aria-label="Directory chapters" className="border-b border-line lg:col-span-5">
        {CHAPTERS.map((item, index) => {
          const selected = index === active;
          return (
            <Reveal key={item.id} variant="left" delay={index * 90} className="relative border-t border-line py-6">
              {selected && (
                <span
                  key={item.id}
                  aria-hidden="true"
                  className={`chapter-progress ${autoplay ? 'is-running' : 'is-full'}`}
                  style={{ animationPlayState: running ? 'running' : 'paused' }}
                  onAnimationEnd={() => go((active + 1) % CHAPTERS.length, false)}
                />
              )}
              <button
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => go(index, true)}
                className={`group flex w-full items-baseline gap-5 text-left transition duration-500 ${
                  selected ? 'opacity-100' : 'opacity-55 hover:opacity-100'
                }`}
              >
                <span className={`font-display text-2xl tabular-nums transition duration-500 ${selected ? 'text-brass' : 'text-muted'}`}>
                  {item.num}
                </span>
                <span className={`font-display text-2xl font-medium text-canopy transition-transform duration-500 ${selected ? '' : 'group-hover:translate-x-1.5'}`}>
                  {item.title}
                </span>
              </button>
              <div className={`chapter-body ${selected ? 'is-open' : ''}`}>
                <div>
                  {selected && (
                    <div className="pl-11 pt-3">
                      <p className="text-sm leading-relaxed text-muted">{item.body}</p>
                      <button
                        type="button"
                        onClick={() => onTrigger(item.action)}
                        className="group mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-forest underline-offset-4 hover:underline"
                      >
                        {item.cta} <Arrow />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </Reveal>
          );
        })}
      </div>

      <Reveal variant="clip" delay={150} className="lg:col-span-7">
        <figure
          ref={tiltRef}
          onPointerEnter={() => setHovering(true)}
          onPointerLeave={() => setHovering(false)}
          className="relative overflow-hidden rounded-3xl border border-line bg-paper shadow-float"
        >
          <span aria-hidden="true" className="tilt-glare" />
          <div className="relative aspect-[16/10] overflow-hidden bg-deep">
            {previous !== null && (
              <img
                key={`out-${CHAPTERS[previous].id}-${chapter.id}`}
                src={CHAPTERS[previous].image}
                alt=""
                className="chapter-img-out absolute inset-0 h-full w-full object-cover"
              />
            )}
            <img
              key={chapter.id}
              src={chapter.image}
              alt={chapter.alt}
              className="chapter-img-in absolute inset-0 h-full w-full object-cover"
            />
            <span
              key={`num-${chapter.id}`}
              aria-hidden="true"
              className="absolute right-6 top-4 animate-rise font-display text-7xl font-normal italic text-white/85 drop-shadow-[0_4px_24px_rgba(0,0,0,0.4)] sm:text-8xl"
            >
              {chapter.num}
            </span>
          </div>
          <figcaption className="relative flex flex-wrap items-center justify-between gap-4 border-t border-line bg-ivory px-6 py-4">
            <div key={`cap-${chapter.id}`} className="animate-slide-in">
              <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-brass">
                {chapter.plate} <span className="ml-2 text-muted">/ 0{CHAPTERS.length}</span>
              </p>
              <p className="mt-0.5 text-sm font-medium text-ink">{chapter.title}</p>
            </div>
            <MagneticButton onClick={() => onTrigger(chapter.action)} className="primary-button btn-shine group">
              {chapter.cta} <Arrow />
            </MagneticButton>
          </figcaption>
        </figure>
      </Reveal>
    </div>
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
  const reduced = usePrefersReducedMotion();
  const [heroTab, setHeroTab] = useState('people');
  const [showLoader, setShowLoader] = useState(() => {
    try {
      return !sessionStorage.getItem(INTRO_SEEN_KEY) && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  });
  const [ready, setReady] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const leaveTimer = useRef(0);
  const header = useHeaderState();
  const activeSection = useActiveSection(NAV.map((n) => n.id));

  const heroRef = useSpotlight();
  useScrollProgress(heroRef, { mode: 'exit', disabled: reduced });
  const arrivalRef = useSpotlight();
  const phoneRef = useRef(null);
  useScrollProgress(phoneRef, { disabled: reduced });

  useEffect(() => {
    try { sessionStorage.setItem(INTRO_SEEN_KEY, '1'); } catch { /* storage unavailable */ }
    if (showLoader) return undefined;
    // Two frames so the hidden state paints before the entrance transition starts.
    let inner = 0;
    const outer = requestAnimationFrame(() => { inner = requestAnimationFrame(() => setReady(true)); });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => clearTimeout(leaveTimer.current), []);

  /** Sweep a curtain over the page, then hand off to the 3D directory. */
  const leaveWith = (fn) => (...args) => {
    if (reduced) {
      fn(...args);
      return;
    }
    setLeaving(true);
    clearTimeout(leaveTimer.current);
    leaveTimer.current = setTimeout(() => {
      fn(...args);
      leaveTimer.current = setTimeout(() => setLeaving(false), 1500);
    }, 720);
  };

  const go = {
    directory: leaveWith(onOpenDirectory),
    person: leaveWith(onSelectPerson),
    lot: leaveWith(onSelectLot),
    block: leaveWith(onSelectBlock),
    landmark: leaveWith(onOpenLandmark),
    finder: leaveWith(onOpenFinder),
  };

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

  function triggerChapter(action) {
    if (action.type === 'finder') go.finder(action.tab);
    else if (action.type === 'block') go.block(action.section);
    else if (action.type === 'landmark') go.landmark(action.kind);
    else go.directory();
  }

  const ledger = [
    {
      eyebrow: 'Mapped inventory',
      value: metrics?.totalLots,
      fallback: '2,688',
      note: metrics ? `${metrics.totalSpaces.toLocaleString()} total interment spaces` : 'Lawn & columbarium lots',
    },
    {
      eyebrow: 'Available today',
      value: metrics?.availableLots,
      fallback: '—',
      note: 'Open for family selection',
    },
    {
      eyebrow: 'Sanctuary layout',
      value: blocks?.length || 28,
      format: (n) => `${Math.round(n)} blocks`,
      note: '26 lawn blocks · 2 niche walls',
    },
    {
      eyebrow: 'Lots starting from',
      value: metrics?.minPrice ?? undefined,
      fallback: '₱45,000',
      format: (n) => currency.format(Math.round(n)),
      note: 'Illustrative sample pricing',
    },
  ];

  return (
    <div className="min-h-dvh overflow-x-clip bg-paper text-ink">
      {showLoader && <Preloader onReveal={() => setReady(true)} onDone={() => setShowLoader(false)} />}
      {leaving && (
        <div className="page-curtain" role="status" aria-label="Opening the 3D directory">
          <img src="/brand/monte-cielo-logo.png" alt="" width="240" height="112" />
        </div>
      )}

      {/* Header */}
      <header
        className={`site-header sticky top-0 z-40 text-ivory ${header.hidden ? 'is-hidden' : ''} ${
          header.scrolled ? 'border-b border-white/10 bg-deep/80 shadow-[0_10px_40px_-20px_rgba(0,0,0,0.6)] backdrop-blur-xl' : 'bg-deep'
        }`}
      >
        <div className={`mx-auto flex max-w-[1380px] items-center justify-between gap-6 px-4 transition-[height] duration-500 sm:px-8 ${header.scrolled ? 'h-14' : 'h-[4.5rem]'}`}>
          <a href="#top" className="group flex items-center gap-3 rounded-lg">
            <img src="/brand/monte-cielo-logo.png" alt="" width="240" height="112" className="h-9 w-auto transition duration-500 group-hover:rotate-[-4deg] group-hover:brightness-110" />
            <span className="leading-none">
              <span className="block font-display text-[1.35rem] font-normal leading-none">Monte Cielo</span>
              <span className="mt-1 block text-[0.6rem] font-semibold uppercase tracking-[0.34em] text-brass-light transition-[letter-spacing] duration-500 group-hover:tracking-[0.42em]">
                Eternal Gardens
              </span>
            </span>
          </a>

          <nav aria-label="Primary" className="hidden items-center gap-8 text-[0.875rem] font-medium text-ivory/75 md:flex">
            {NAV.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={activeSection === item.id ? 'location' : undefined}
                className={`nav-link transition hover:text-ivory ${activeSection === item.id ? 'is-active text-ivory' : ''}`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            {metrics?.availableLots > 0 && (
              <span className="hidden items-center gap-2 text-xs text-ivory/70 lg:inline-flex">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#87bfa7] opacity-70 motion-reduce:animate-none" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#87bfa7]" />
                </span>
                <span className="tabular-nums">{metrics.availableLots.toLocaleString()} available</span>
              </span>
            )}
            <MagneticButton
              strength={0.2}
              onClick={go.directory}
              className="btn-shine group inline-flex min-h-10 items-center gap-2 rounded-xl bg-ivory px-4 py-2 text-sm font-semibold text-canopy hover:bg-brass-soft"
            >
              Open 3D Directory <Arrow />
            </MagneticButton>
          </div>
        </div>
        <ScrollProgressBar />
      </header>

      <main id="top">
        {/* Act I — Sanctuary hero with the live 3D chapel */}
        <section ref={heroRef} className="spotlight grain relative overflow-x-clip bg-deep text-ivory">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="aurora aurora-a" />
            <div className="aurora aurora-b" />
            <div className="aurora aurora-c" />
            <Particles count={70} />
          </div>

          <div className="relative z-[2] mx-auto grid max-w-[1380px] grid-cols-1 items-center gap-12 px-4 pb-20 pt-10 sm:px-8 sm:pb-28 sm:pt-14 lg:min-h-[calc(100dvh-4.5rem)] lg:grid-cols-12 lg:gap-10 lg:py-20">
            <div className="hero-copy relative z-20 lg:col-span-5">
              <Reveal variant="fade" when={ready} className="flex items-center gap-3">
                <span className={`draw-line w-10 bg-brass-light ${ready ? 'is-in' : ''}`} />
                <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.24em] text-brass-light">
                  General Santos City · Memorial Sanctuary
                </p>
              </Reveal>
              <h1 className={`mt-5 font-display text-[2.75rem] font-normal leading-[0.98] tracking-[-0.02em] sm:text-[3.75rem] xl:text-[4.6rem] ${ready ? 'is-in' : ''}`}>
                <SplitWords
                  baseDelay={120}
                  step={85}
                  words={[...'Every visit begins with a'.split(' '), <><em className="gold-shimmer font-normal italic">name</em>.</>]}
                />
              </h1>
              <Reveal variant="blur" when={ready} delay={650}>
                <p className="mt-6 max-w-lg text-[1.025rem] leading-[1.68] text-ivory/75">
                  Monte Cielo Eternal Gardens brings serene landscaped avenues, a roundabout chapel, and a living 3D lot directory into one quiet experience—guiding every visitor from the main gate to the exact resting place.
                </p>
              </Reveal>

              {/* Quick-find tablet */}
              <Reveal variant="up" when={ready} delay={820}>
                <div className="mt-8 rounded-2xl border border-white/15 bg-ivory p-4 text-ink shadow-[0_30px_80px_-30px_rgba(0,0,0,0.65)] ring-1 ring-brass-light/0 transition duration-500 focus-within:ring-4 focus-within:ring-brass-light/30">
                  <div role="tablist" aria-label="Quick directory lookup" className="relative mb-3 grid grid-cols-2 gap-1 rounded-xl bg-paper p-1">
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-1 left-1 w-[calc(50%-0.375rem)] rounded-lg bg-white shadow-soft transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)]"
                      style={{ transform: heroTab === 'lots' ? 'translateX(calc(100% + 0.25rem))' : 'none' }}
                    />
                    {[
                      { id: 'people', label: 'Find a loved one' },
                      { id: 'lots', label: 'Search by lot ID' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={heroTab === tab.id}
                        onClick={() => setHeroTab(tab.id)}
                        className={`relative min-h-9 rounded-lg text-sm font-medium transition duration-300 ${
                          heroTab === tab.id ? 'text-canopy' : 'text-muted hover:text-ink'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {!lots ? (
                    <div className="h-[74px] animate-pulse rounded-xl bg-cream" aria-label="Loading search directory" />
                  ) : heroTab === 'people' ? (
                    <DeceasedSearch index={people} onSelect={go.person} />
                  ) : (
                    <SearchBox lots={lots} onSelect={go.lot} scope="all blocks" />
                  )}
                </div>
              </Reveal>

              <Reveal variant="fade" when={ready} delay={1000} className="mt-6 flex flex-wrap items-center gap-5 text-sm">
                <button
                  type="button"
                  onClick={go.directory}
                  className="group inline-flex items-center gap-1.5 font-semibold text-brass-light underline-offset-4 transition hover:text-ivory hover:underline"
                >
                  Enter 3D Grounds <Arrow />
                </button>
                <a href="#masterplan" className="text-ivory/75 underline-offset-4 transition hover:text-ivory hover:underline">
                  Inspect 28-block plan
                </a>
                <span className="text-xs text-ivory/45">Demo dataset</span>
              </Reveal>
            </div>

            <div className="relative lg:col-span-7">
              <div className="hero-stage relative">
                <div aria-hidden="true" className="hero-glow" />
                <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 hidden aspect-square w-[112%] -translate-x-1/2 -translate-y-1/2 lg:block">
                  <div className="hero-orbit" />
                </div>
                <Reveal variant="clip" when={ready} delay={350}>
                  <Suspense
                    fallback={(
                      <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl border border-white/15 bg-canopy lg:aspect-[5/4]">
                        <img src="/intro/chapel.jpg" alt="Monte Cielo Chapel" className="h-full w-full object-cover" />
                      </div>
                    )}
                  >
                    <ChapelPreview3D onOpenChapel={() => go.landmark('chapel')} />
                  </Suspense>
                </Reveal>
              </div>
            </div>
          </div>

          <Reveal
            variant="fade"
            when={ready}
            delay={1400}
            className="pointer-events-none absolute bottom-6 left-1/2 hidden -translate-x-1/2 lg:block"
          >
            <a href="#grounds" className="scroll-cue pointer-events-auto text-[0.65rem] font-semibold uppercase tracking-[0.3em] text-ivory/50 transition hover:text-ivory">
              <span className="scroll-cue-line" />
              Scroll
            </a>
          </Reveal>
        </section>

        {/* Act II — Ledger */}
        <section aria-label="Grounds summary" className="relative border-b border-line bg-ivory">
          <Reveal variant="fade" className="absolute inset-x-0 top-0">
            <span className="draw-line bg-gradient-to-r from-brass via-brass-light to-transparent" />
          </Reveal>
          <div className="mx-auto grid max-w-[1380px] grid-cols-2 divide-x divide-y divide-line sm:grid-cols-4 sm:divide-y-0">
            {ledger.map((item, i) => (
              <Reveal key={item.eyebrow} variant="up" delay={i * 110} className="group relative px-5 py-8 transition-colors duration-500 hover:bg-white sm:px-8 sm:py-11">
                <p className="eyebrow">{item.eyebrow}</p>
                <p className="mt-2 font-display text-3xl font-medium tabular-nums text-canopy sm:text-[2.6rem]">
                  {typeof item.value === 'number'
                    ? <CountUp value={item.value} format={item.format} delay={i * 110 + 200} />
                    : item.fallback}
                </p>
                <p className="mt-1 text-xs text-muted sm:text-sm">{item.note}</p>
                <span aria-hidden="true" className="absolute bottom-0 left-0 h-px w-full origin-left scale-x-0 bg-brass transition-transform duration-700 group-hover:scale-x-100" />
              </Reveal>
            ))}
          </div>
        </section>

        {/* Act III — Cinematic aerial */}
        <div id="grounds">
          <CinematicAerial reduced={reduced} onOpenDirectory={go.directory} />
        </div>

        {/* Act IV — Interactive masterplan */}
        <section id="masterplan" className="mx-auto max-w-[1380px] scroll-mt-16 px-4 py-24 sm:px-8 sm:py-32">
          <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <Reveal variant="fade"><p className="eyebrow">Interactive masterplan</p></Reveal>
              <RevealHeading
                text="Orient yourself across all twenty-eight blocks"
                className="mt-2.5 font-display text-4xl font-medium leading-[1.06] text-canopy sm:text-6xl"
              />
            </div>
            <Reveal variant="blur" delay={300} className="max-w-md">
              <p className="text-sm leading-relaxed text-muted sm:text-base">
                Hover or select any section on the grounds blueprint to inspect live availability, remaining interment capacity, and starting PHP pricing before entering 3D.
              </p>
            </Reveal>
          </div>

          <Reveal variant="scale" delay={150}>
            <MasterplanExplorer lots={lots} onSelectBlock={go.block} onOpenLandmark={go.landmark} />
          </Reveal>
        </section>

        <MarqueeBand />

        {/* Act V — Four chapters */}
        <section id="directory" className="scroll-mt-16 border-b border-line bg-white py-24 sm:py-32">
          <div className="mx-auto max-w-[1380px] px-4 sm:px-8">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <Reveal variant="fade"><p className="eyebrow">Inside the directory</p></Reveal>
                <RevealHeading
                  text="Designed so no family walks uncertain"
                  className="mt-2.5 font-display text-4xl font-medium leading-[1.06] text-canopy sm:text-6xl"
                />
              </div>
              <Reveal variant="fade" delay={300}>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-muted">Four chapters · {reduced ? 'Select to view' : 'Auto-playing'}</p>
              </Reveal>
            </div>
            <ChapterGallery reduced={reduced} onTrigger={triggerChapter} />
          </div>
        </section>

        {/* Act VI — Offerings & live niche wall */}
        <section id="offerings" className="mx-auto max-w-[1380px] scroll-mt-16 px-4 py-24 sm:px-8 sm:py-32">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-stretch">
            <div className="flex flex-col justify-between lg:col-span-5">
              <div>
                <Reveal variant="fade"><p className="eyebrow">Memorial offerings</p></Reveal>
                <RevealHeading
                  text="Lawn plots & columbarium niches"
                  className="mt-2.5 font-display text-4xl font-medium leading-[1.06] text-canopy sm:text-5xl"
                />
                <Reveal variant="blur" delay={200}>
                  <p className="mt-4 text-base leading-relaxed text-muted">
                    Whether selecting a serene turf lot beneath mature trees or a sheltered niche along the eastern wall, every space lists real-time availability and transparent pricing.
                  </p>
                </Reveal>

                <div className="mt-8 border-b border-line">
                  {(metrics?.offerings ?? LOT_OFFERINGS.map((o) => ({ ...o, available: null, total: null, from: null }))).map((item, i) => (
                    <Reveal key={item.type} variant="left" delay={i * 120} className="offer-row flex items-center justify-between gap-4 border-t border-line py-5">
                      <div>
                        <h3 className="font-display text-2xl font-medium text-canopy">{item.title}</h3>
                        <p className="mt-1 text-xs text-muted">{item.detail}</p>
                        {item.available !== null && (
                          <p className="mt-1.5 text-xs font-semibold tabular-nums text-forest">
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
                          onClick={() => go.finder('lots')}
                          className="group mt-1 inline-flex items-center gap-1 text-xs font-semibold text-forest underline-offset-4 hover:underline"
                        >
                          Search lots <Arrow />
                        </button>
                      </div>
                    </Reveal>
                  ))}
                </div>
              </div>

              <Reveal variant="up" delay={200}>
                <button
                  type="button"
                  onClick={go.directory}
                  className="group mt-8 flex w-full items-center gap-4 rounded-2xl border border-line bg-white p-4 text-left transition duration-500 hover:-translate-y-1 hover:shadow-float"
                >
                  <span className="h-16 w-24 shrink-0 overflow-hidden rounded-xl">
                    <img src="/intro/aerial.jpg" alt="" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-canopy">Compare every block side by side</span>
                    <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-forest">
                      Launch full 3D directory <Arrow />
                    </span>
                  </span>
                </button>
              </Reveal>
            </div>

            <Reveal variant="right" delay={150} className="lg:col-span-7">
              <NicheElevationPreview lots={lots} onSelectBlock={go.block} />
            </Reveal>
          </div>
        </section>

        {/* Act VII — Arrival */}
        <section ref={arrivalRef} id="arrival" className="spotlight grain relative scroll-mt-16 overflow-hidden border-t border-line bg-deep text-ivory">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="aurora aurora-b" />
            <Particles count={45} rgb="246,214,140" />
          </div>
          <div className="relative z-[2] mx-auto grid max-w-[1380px] items-center gap-14 px-4 py-24 sm:px-8 lg:grid-cols-12 lg:py-32">
            <div ref={phoneRef} className="relative flex justify-center lg:col-span-5">
              <div aria-hidden="true" className="phone-ring" />
              <div aria-hidden="true" className="phone-ring is-late" />
              <Reveal variant="scale" className="relative">
                <div className="phone-parallax relative">
                <div aria-hidden="true" className="phone-halo" />
                <div className="phone-float relative w-[260px] rounded-[2.6rem] border-[6px] border-[#071411] bg-[#071411] p-1.5 shadow-[0_50px_100px_-30px_rgba(0,0,0,0.8)] sm:w-[290px]">
                  <img
                    src="/intro/mobile-route.png"
                    alt="Mobile walking route on Monte Cielo Lot Directory"
                    className="w-full rounded-[2.1rem] object-cover"
                  />
                </div>
                </div>
              </Reveal>
            </div>

            <div className="lg:col-span-7">
              <Reveal variant="fade">
                <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.22em] text-brass-light">
                  On-site arrival · General Santos City
                </p>
              </Reveal>
              <RevealHeading
                text="Guidance in your pocket, from the gate inward"
                className="mt-3 font-display text-4xl font-medium leading-tight sm:text-6xl"
              />
              <Reveal variant="blur" delay={250}>
                <p className="mt-4 max-w-2xl text-base leading-relaxed text-ivory/75">
                  Open the directory right at the main entrance. Follow walking distances, step-by-step turns, or eye-level Street View at your own pace.
                </p>
              </Reveal>

              <ol className="mt-12 grid gap-8 sm:grid-cols-2">
                {ARRIVAL_STEPS.map((item, i) => (
                  <Reveal as="li" key={item.step} variant="up" delay={i * 120} className="group">
                    <span className="draw-line bg-white/20" style={{ '--reveal-delay': `${i * 120 + 200}ms` }} />
                    <div className="pt-4">
                      <span className="font-display text-xl text-brass-light transition duration-500 group-hover:text-[#edd3a1]">{item.step}</span>
                      <h3 className="mt-1 font-semibold text-ivory transition-transform duration-500 group-hover:translate-x-1">{item.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-ivory/70">{item.body}</p>
                    </div>
                  </Reveal>
                ))}
              </ol>

              <Reveal variant="up" delay={300} className="mt-12 flex flex-wrap gap-3">
                <MagneticButton
                  onClick={() => go.finder('people')}
                  className="btn-shine group inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brass px-6 py-2.5 text-sm font-semibold text-deep hover:bg-brass-light"
                >
                  Find a loved one <Arrow />
                </MagneticButton>
                <MagneticButton
                  onClick={() => go.landmark('entrance')}
                  className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/25 px-6 py-2.5 text-sm font-semibold text-ivory hover:border-brass-light hover:bg-white/10"
                >
                  Open Gate Guide in 3D
                </MagneticButton>
              </Reveal>
            </div>
          </div>
        </section>

        {/* Act VIII — Private consultation */}
        <section id="inquire" className="mx-auto max-w-[1380px] px-4 py-24 sm:px-8 sm:py-32">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Reveal variant="fade"><p className="eyebrow">Monte Cielo Eternal Gardens</p></Reveal>
              <RevealHeading
                text="Plan quietly, at your own pace"
                className="mt-2.5 font-display text-4xl font-medium leading-[1.06] text-canopy sm:text-5xl"
              />
              <Reveal variant="blur" delay={200}>
                <p className="mt-4 text-base leading-relaxed text-muted">
                  Browse any available plot in 3D, review interment capacity and listed PHP pricing, or leave a note for our grounds team.
                </p>
              </Reveal>
              <Reveal variant="up" delay={300}>
                <MagneticButton onClick={go.directory} className="secondary-button group mt-7">
                  Open 3D Lot Directory <Arrow />
                </MagneticButton>
              </Reveal>
            </div>
            <Reveal variant="up" delay={150} className="lg:col-span-7">
              <InquiryLedger />
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="relative overflow-hidden border-t border-white/10 bg-deep text-ivory grain">
        <div className="mx-auto max-w-[1380px] px-4 pt-20 sm:px-8">
          <RevealHeading
            as="p"
            aria-hidden="true"
            text="Monte Cielo"
            step={110}
            className="wordmark select-none whitespace-nowrap text-center font-display font-normal"
          />
        </div>
        <div className="relative mx-auto flex max-w-[1380px] flex-col justify-between gap-6 border-t border-white/10 px-4 py-10 sm:px-8 md:flex-row md:items-center">
          <div className="flex items-center gap-3">
            <img src="/brand/monte-cielo-logo.png" alt="" width="240" height="112" className="h-9 w-auto" />
            <div>
              <p className="font-display text-lg font-medium text-ivory">Monte Cielo Eternal Gardens</p>
              <p className="text-xs text-ivory/60">General Santos City · Interactive Lot Directory Prototype (Demo data)</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-ivory/75">
            <button type="button" onClick={go.directory} className="nav-link transition hover:text-ivory">3D Directory</button>
            <button type="button" onClick={() => go.finder('people')} className="nav-link transition hover:text-ivory">Loved-One Search</button>
            <button type="button" onClick={() => go.block('N')} className="nav-link transition hover:text-ivory">Niche Walls</button>
            <a href="?admin=1" className="text-ivory/45 transition hover:text-ivory/80">Admin Tracing</a>
            <a href="#top" className="group inline-flex items-center gap-2 text-ivory/60 transition hover:text-ivory">
              Back to top
              <span className="grid h-8 w-8 place-items-center rounded-full border border-white/20 transition duration-500 group-hover:-translate-y-1 group-hover:border-brass-light">↑</span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
