import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { APARTMENT_BLOCKS, capacityOf } from '../constants';
import { currency } from '../lib/format';
import DeceasedSearch from './DeceasedSearch';
import MasterplanExplorer from './MasterplanExplorer';
import SearchBox from './SearchBox';
import HeroCarousel from './intro/HeroCarousel';
import PageDropMenu, { PageDropArrival, useAfterArrival } from './intro/PageDropMenu';
import Preloader from './intro/Preloader';
import { SocialDock, SocialIconLinks, SocialSection } from './intro/Socials';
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
import {
  AgentBand,
  BookingSection,
  LocationSection,
  ProductsSection,
  PromoBar,
  ServicesSection,
} from './intro/BusinessSections';
import { BRAND, CONTACT } from './intro/siteContent';

const ChapelPreview3D = lazy(() => import('./ChapelPreview3D'));

// The cinematic intro plays on a visitor's first ever visit; add ?intro to the URL to replay it.
const INTRO_SEEN_KEY = 'mc-first-visit-intro';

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
    body: 'Pan, tilt, and orbit across the grounds. Occupied lots bear headstones, selected plots rise beneath a brass beacon, and every available lot shows transparent PHP pricing.',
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
    body: 'Continue along the tree-lined avenue, keeping right as you go counterclockwise around the chapel plaza.',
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

const CINE_WORDS = 'Twenty-eight blocks. Tree-lined avenues. A chapel at the heart of it all — and every resting place, mapped.'.split(' ');
/* Two pages share this component: the home page and the 3D Directory page (?view=3d-directory).
   A nav item with `page` lives on that page; the rest are sections of the current page. */
const NAV = {
  home: [
    { id: 'products', label: 'Products' },
    { id: 'services', label: 'Services' },
    { id: 'top', label: '3D Directory', page: 'directory' },
    { id: 'community', label: 'Follow us' },
    { id: 'book', label: 'Book with us' },
  ],
  directory: [
    { id: 'find', label: 'Find a loved one' },
    { id: 'masterplan', label: 'Masterplan' },
    { id: 'how-it-works', label: 'How it works' },
    { id: 'arrival', label: 'Visiting' },
    { id: 'location', label: 'Directions' },
  ],
};
const PAGE_SECTIONS = {
  home: ['products', 'services', 'directory-teaser', 'careers', 'community', 'book', 'location'],
  directory: ['find', 'grounds', 'masterplan', 'how-it-works', 'arrival', 'location'],
};

/* Poster cards for the page drop menu: where each page can take you next. */
const DROP_CARDS = {
  home: [
    { id: 'products', title: 'Products', line: 'Lawn lots, family estates and columbary vaults', image: '/site/site-view.jpg', tint: '#14302a' },
    { id: 'services', title: 'Services', line: 'E-libing, cremation and interment', image: '/site/elibing-camera.jpg', tint: '#4a3a22' },
    { id: 'top', page: 'directory', title: '3D Directory', line: 'Find a loved one on the 3D grounds', image: '/intro/aerial.jpg', tint: '#1f4a3f' },
    { id: 'community', title: 'Follow us', line: 'News, events and promos', image: '/site/anniversary.jpg', tint: '#2c2a33' },
    { id: 'book', title: 'Book with us', line: 'Visit, book or talk to an agent', image: '/site/chapel-front.jpg', tint: '#5b3f1e' },
  ],
  directory: [
    { id: 'top', page: 'home', title: 'Home', line: 'Lots, services and promos', image: '/site/site-view.jpg', tint: '#14302a' },
    { id: 'find', title: 'Find a loved one', line: 'Search by name, block or lot', image: '/intro/explore-lot.jpg', tint: '#1f4a3f' },
    { id: 'masterplan', title: 'Masterplan', line: 'Every block, before you arrive', image: '/intro/route-desktop.jpg', tint: '#2c2a33' },
    { id: 'how-it-works', title: 'How it works', line: 'From a name to the resting place', image: '/intro/chapel-guide.jpg', tint: '#4a3a22' },
    { id: 'location', title: 'Directions', line: 'Getting to the park', image: '/intro/chapel.jpg', tint: '#5b3f1e' },
  ],
};

/** URL of a page, optionally at one of its sections. */
export function pageUrl(page, id) {
  const url = new URL(window.location.href);
  ['lot', 'directions'].forEach((name) => url.searchParams.delete(name));
  if (page === 'directory') url.searchParams.set('view', '3d-directory');
  else url.searchParams.delete('view');
  url.hash = id ? id : '';
  return url.pathname + url.search + url.hash;
}

function Arrow({ className = '' }) {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`btn-arrow ${className}`}>
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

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

const TEASER_POINTS = [
  { title: 'Search by name or lot ID', body: 'Life dates, block, row and lot in seconds.', icon: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-4.35-4.35' },
  { title: 'Walk straight to them', body: 'A route from the main gate, turn by turn.', icon: 'M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z' },
  { title: 'See what is open', body: 'Live availability and prices, lot by lot.', icon: 'M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v5H4zM13 14h7v5h-7z' },
];

/* Home page: a short introduction to the 3D Lot Directory, which has its own page. */
function DirectoryTeaser({ available, onOpen, moreProps }) {
  const frameRef = useTilt(4);
  const sectionRef = useSpotlight();
  return (
    <section ref={sectionRef} id="directory-teaser" aria-labelledby="directory-teaser-heading" className="spotlight grain relative scroll-mt-16 overflow-hidden bg-deep text-ivory">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="aurora aurora-a" />
        <div className="aurora aurora-c" />
      </div>
      <div className="relative z-[2] mx-auto grid max-w-[1380px] items-center gap-14 px-4 py-24 sm:px-8 lg:grid-cols-12 lg:py-28">
        <div className="lg:col-span-5">
          <Reveal variant="fade">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.24em] text-brass-light">3D Lot Directory</p>
          </Reveal>
          <RevealHeading
            id="directory-teaser-heading"
            text="Find a loved one, then walk straight to them"
            className="mt-3 font-display text-4xl font-medium leading-[1.05] sm:text-[3.4rem]"
          />
          <Reveal variant="blur" delay={200}>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-ivory/70">
              Explore the whole park in 3D before you visit — every lawn block and niche wall, from your phone or computer.
            </p>
          </Reveal>
          <ul className="mt-9 space-y-5">
            {TEASER_POINTS.map((point, i) => (
              <Reveal as="li" key={point.title} variant="left" delay={250 + i * 110} className="flex gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/15 bg-white/5 text-brass-light">
                  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={point.icon} /></svg>
                </span>
                <span>
                  <span className="block font-semibold text-ivory">{point.title}</span>
                  <span className="mt-0.5 block text-sm text-ivory/60">{point.body}</span>
                </span>
              </Reveal>
            ))}
          </ul>
          <Reveal variant="up" delay={550} className="mt-10 flex flex-wrap items-center gap-3">
            <MagneticButton onClick={onOpen} className="btn-shine group inline-flex min-h-12 items-center gap-2 rounded-xl bg-brass px-6 py-2.5 text-sm font-semibold text-deep hover:bg-brass-light">
              Open 3D Directory <Arrow />
            </MagneticButton>
            <a {...moreProps} className="group inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/25 px-6 py-2.5 text-sm font-semibold text-ivory transition hover:border-brass-light hover:bg-white/10">
              See how it works
            </a>
          </Reveal>
        </div>

        <Reveal variant="right" delay={150} className="lg:col-span-7">
          <div className="relative pb-10 sm:pb-14">
            <div ref={frameRef} className="overflow-hidden rounded-2xl border border-white/15 bg-[#0b1b17] shadow-[0_50px_100px_-40px_rgba(0,0,0,0.9)]">
              <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-2.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                <span className="ml-3 hidden truncate text-[0.7rem] text-ivory/45 sm:inline">Monte Cielo · 3D Lot Directory</span>
              </div>
              <img src="/intro/route-desktop.jpg" alt="The 3D Lot Directory showing a walking route from the main gate to Lot E1-07-01" loading="lazy" className="block w-full" />
            </div>
            <div className="teaser-phone absolute -bottom-2 left-4 w-[26%] min-w-[96px] max-w-[170px] rounded-[1.4rem] border-[4px] border-[#071411] bg-[#071411] p-1 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)] sm:left-8">
              <img src="/intro/mobile-route.png" alt="" loading="lazy" className="w-full rounded-[1.05rem]" />
            </div>
            {available > 0 && (
              <div className="absolute -top-4 right-4 flex items-center gap-2 rounded-full border border-white/15 bg-deep/85 px-4 py-2 text-xs font-semibold text-ivory backdrop-blur-md sm:right-8">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#87bfa7] opacity-70 motion-reduce:animate-none" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#87bfa7]" />
                </span>
                <span className="tabular-nums">{available.toLocaleString()} lots available now</span>
              </div>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export default function IntroPage({
  page = 'home',
  onNavigate,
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
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
      if (new URLSearchParams(window.location.search).has('intro')) return true;
      return !localStorage.getItem(INTRO_SEEN_KEY);
    } catch {
      return false;
    }
  });
  const [ready, setReady] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const leaveTimer = useRef(0);
  const [bookingRequest, setBookingRequest] = useState(null);
  const header = useHeaderState();
  const [menuOpen, setMenuOpen] = useState(false);
  const arrived = useAfterArrival();
  const stageRef = useRef(null);
  const nav = NAV[page];
  const activeSection = useActiveSection(nav.filter((n) => !n.page).map((n) => n.id));
  const activeLabel = nav.find((n) => !n.page && n.id === activeSection)?.label;

  const heroRef = useSpotlight();
  useScrollProgress(heroRef, { mode: 'exit', disabled: reduced });
  // The finder section now sits below the opening carousel, so it animates in on scroll.
  const findInView = useInView(heroRef);
  const findShown = ready && findInView;
  const arrivalRef = useSpotlight();
  const phoneRef = useRef(null);
  useScrollProgress(phoneRef, { disabled: reduced });

  useEffect(() => {
    try { localStorage.setItem(INTRO_SEEN_KEY, '1'); } catch { /* storage unavailable */ }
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

  // Arriving from the other page: start at its top, or at the section named in the URL.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    const el = id && id !== 'top' ? document.getElementById(id) : null;
    if (!el) { window.scrollTo({ top: 0, behavior: 'instant' }); return undefined; }
    const timer = setTimeout(() => el.scrollIntoView({ block: 'start', behavior: 'instant' }), 60);
    return () => clearTimeout(timer);
  }, []);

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

    return { totalLots, availableLots, totalSpaces, minPrice };
  }, [lots, totals]);

  /** Pre-select a product or service in the booking form and bring the form into view. */
  function pickForBooking(id) {
    setBookingRequest({ id, at: Date.now() });
    goTo('book');
  }

  const liveInventory = useMemo(() => {
    if (!lots) return null;
    const summarize = (subset) => {
      const open = subset.filter((lot) => lot.status === 'available');
      const prices = open.map((lot) => lot.price).filter((p) => p !== null);
      return { open: open.length, from: prices.length ? Math.min(...prices) : null };
    };
    return {
      lawn: summarize(lots.filter((lot) => !APARTMENT_BLOCKS[lot.section])),
      niche: summarize(lots.filter((lot) => APARTMENT_BLOCKS[lot.section])),
    };
  }, [lots]);

  function scrollToId(id, instant = false) {
    document.getElementById(id)?.scrollIntoView({ behavior: instant || reduced ? 'instant' : 'smooth', block: 'start' });
  }

  /** Go to a section, switching pages when it lives on the other one. `instant` jumps (under a cover). */
  function goTo(id, targetPage, instant = false) {
    const owner = targetPage ?? (PAGE_SECTIONS[page].includes(id) ? page : page === 'home' ? 'directory' : 'home');
    if (owner === page && id === 'top') window.scrollTo({ top: 0, behavior: instant ? 'instant' : 'smooth' });
    else if (owner === page && document.getElementById(id)) scrollToId(id, instant);
    else onNavigate?.(owner, id);
  }

  /** Link props for a section anywhere on the site. */
  function linkTo(id, targetPage) {
    const owner = targetPage ?? (PAGE_SECTIONS[page].includes(id) ? page : page === 'home' ? 'directory' : 'home');
    return {
      href: owner === page ? `#${id}` : pageUrl(owner, id),
      onClick: (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
        event.preventDefault();
        goTo(id, owner);
      },
    };
  }

  function handleHeroAction(action) {
    if (action === 'book') scrollToId('book');
    else if (action === 'finder') goTo('find', 'directory');
    else if (action === 'directory') go.directory();
    else if (action === 'agents') scrollToId('careers');
    else pickForBooking(action);
  }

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
    <div className="page-drop-root min-h-dvh overflow-x-clip bg-paper text-ink">
      {showLoader && <Preloader onReveal={() => setReady(true)} onDone={() => setShowLoader(false)} />}
      {leaving && (
        <div className="page-curtain" role="status" aria-label="Opening the 3D directory">
          <img src="/brand/monte-cielo-logo.png" alt="" width="240" height="112" />
        </div>
      )}

      <SocialDock />
      <PageDropMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        stageRef={stageRef}
        reduced={reduced}
        pageLabel={[page === 'home' ? 'Home' : '3D Directory', nav.find((n) => !n.page && n.id === activeSection)?.label].filter(Boolean).join(' › ')}
        cards={DROP_CARDS[page].map((card) => ({
          ...card,
          current: !card.page && card.id === activeSection,
          leavesPage: Boolean(card.page && card.page !== page),
          onSelect: (instant) => goTo(card.id, card.page, instant),
        }))}
      />
      <PageDropArrival />

      <div ref={stageRef}>
      <PromoBar onAvail={() => goTo('book', 'home')} />

      {/* Header */}
      <header
        className={`site-header sticky top-0 z-40 text-ivory ${header.hidden ? 'is-hidden' : ''} ${
          header.scrolled ? 'border-b border-white/10 bg-deep/80 shadow-[0_10px_40px_-20px_rgba(0,0,0,0.6)] backdrop-blur-xl' : 'bg-deep'
        }`}
      >
        <div className={`mx-auto flex max-w-[1380px] items-center justify-between gap-3 px-4 sm:gap-6 transition-[height] duration-500 sm:px-8 ${header.scrolled ? 'h-14' : 'h-[4.5rem]'}`}>
          <a {...(page === 'home' ? { href: '#top' } : linkTo('top', 'home'))} aria-label={`${BRAND.name} home`} className="group flex shrink-0 items-center gap-2.5 rounded-lg sm:gap-3">
            <img src="/brand/monte-cielo-logo.png" alt="" width="240" height="112" className="h-8 w-auto transition duration-500 group-hover:rotate-[-4deg] sm:h-9 group-hover:brightness-110" />
            <span className="leading-none">
              <span className="block whitespace-nowrap font-display text-[1.2rem] font-normal leading-none sm:text-[1.35rem]">Monte Cielo</span>
              <span className="mt-1 block whitespace-nowrap text-[0.55rem] font-semibold uppercase tracking-[0.3em] text-brass-light sm:text-[0.6rem] sm:tracking-[0.34em] transition-[letter-spacing] duration-500 group-hover:tracking-[0.42em]">
                {BRAND.sub}
              </span>
            </span>
          </a>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              className="page-menu-btn group inline-flex min-h-10 min-w-10 items-center justify-center gap-3 rounded-xl border border-white/20 px-2.5 text-sm font-semibold text-ivory transition hover:border-brass-light hover:bg-white/5 sm:min-h-11 sm:px-4 sm:text-[0.95rem]"
            >
              <span className="page-menu-icon" aria-hidden="true"><i /><i /></span>
              <span className="sr-only sm:not-sr-only">Menu</span>
              {activeLabel && (
                <span className="hidden border-l border-white/15 pl-3 font-normal text-ivory/60 transition group-hover:text-ivory/80 lg:inline">{activeLabel}</span>
              )}
            </button>
            <MagneticButton
              strength={0.2}
              onClick={go.directory}
              className="btn-shine group inline-flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-ivory px-3.5 py-2 text-sm font-semibold text-canopy hover:bg-brass-soft sm:px-4"
            >
              <span><span className="hidden sm:inline">Open </span>3D Directory</span> <Arrow />
            </MagneticButton>
          </div>
        </div>
        <ScrollProgressBar />
      </header>

      <main id="top">
        {page === 'home' ? (
          <>
        {/* Act I — Opening carousel, as on the live site */}
        <HeroCarousel ready={ready} onAction={handleHeroAction} />

        <ProductsSection
          live={liveInventory}
          onPick={pickForBooking}
          onExploreLawn={go.directory}
          onExploreNiche={() => go.block('N')}
        />

        <ServicesSection onPick={pickForBooking} />

        <DirectoryTeaser
          available={metrics?.availableLots}
          onOpen={go.directory}
          moreProps={linkTo('how-it-works', 'directory')}
        />

        <AgentBand />

        <SocialSection />

        {/* Act VIII — Book with us, contact and location */}
        <BookingSection request={bookingRequest} />
        <LocationSection />
          </>
        ) : (
          <>
        {/* Page opening — find a loved one, with the live 3D chapel */}
        <section ref={heroRef} id="find" className="spotlight grain relative scroll-mt-16 overflow-x-clip bg-deep text-ivory">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="aurora aurora-a" />
            <div className="aurora aurora-b" />
            <div className="aurora aurora-c" />
            <Particles count={70} />
          </div>

          <div className="relative z-[2] mx-auto grid max-w-[1380px] grid-cols-1 items-center gap-12 px-4 pb-20 pt-10 sm:px-8 sm:pb-28 sm:pt-14 lg:grid-cols-12 lg:gap-10 lg:py-20">
            <div className="hero-copy relative z-20 lg:col-span-5">
              <Reveal variant="fade" when={findShown} className="flex items-center gap-3">
                <span className={`draw-line w-10 bg-brass-light ${findShown ? 'is-in' : ''}`} />
                <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.24em] text-brass-light">
                  3D Lot Directory
                </p>
              </Reveal>
              <h1 className={`mt-5 font-display text-[2.75rem] font-normal leading-[0.98] tracking-[-0.02em] sm:text-[3.75rem] xl:text-[4.6rem] ${findShown ? 'is-in' : ''}`}>
                <SplitWords
                  baseDelay={120}
                  step={85}
                  words={[...'Every visit begins with a'.split(' '), <><em className="gold-shimmer font-normal italic">name</em>.</>]}
                />
              </h1>
              <Reveal variant="blur" when={findShown} delay={650}>
                <p className="mt-6 max-w-lg text-[1.025rem] leading-[1.68] text-ivory/75">
                  Search by name or lot ID, then follow a walking route from the main gate to the exact resting place.
                </p>
              </Reveal>

              {/* Quick-find tablet */}
              <Reveal variant="up" when={findShown} delay={820}>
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

              <Reveal variant="fade" when={findShown} delay={1000} className="mt-6 flex flex-wrap items-center gap-5 text-sm">
                <button
                  type="button"
                  onClick={go.directory}
                  className="group inline-flex items-center gap-1.5 font-semibold text-brass-light underline-offset-4 transition hover:text-ivory hover:underline"
                >
                  Enter 3D Grounds <Arrow />
                </button>
              </Reveal>
            </div>

            <div className="relative lg:col-span-7">
              <div className="hero-stage relative">
                <div aria-hidden="true" className="hero-glow" />
                <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 hidden aspect-square w-[112%] -translate-x-1/2 -translate-y-1/2 lg:block">
                  <div className="hero-orbit" />
                </div>
                <Reveal variant="clip" when={findShown} delay={350}>
                  {/* Arriving through the menu, the 3D scene waits until the cover has wiped away. */}
                  {(() => {
                    const still = (
                      <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl border border-white/15 bg-canopy lg:aspect-[5/4]">
                        <img src="/intro/chapel.jpg" alt="Monte Cielo Chapel" className="h-full w-full object-cover" />
                      </div>
                    );
                    return arrived ? (
                      <Suspense fallback={still}>
                        <ChapelPreview3D onOpenChapel={() => go.landmark('chapel')} />
                      </Suspense>
                    ) : still;
                  })()}
                </Reveal>
              </div>
            </div>
          </div>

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
                text="Find your way before you arrive"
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

        {/* Act V — Four chapters */}
        <section id="how-it-works" className="scroll-mt-16 border-b border-line bg-white py-24 sm:py-32">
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
                <a
                  href="#location"
                  className="btn-shine group inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brass px-6 py-2.5 text-sm font-semibold text-deep transition hover:bg-brass-light"
                >
                  Get directions <Arrow />
                </a>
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

        <LocationSection />
          </>
        )}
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
        <div className="relative z-[2] mx-auto grid max-w-[1380px] gap-10 border-t border-white/10 px-4 py-14 sm:grid-cols-2 sm:px-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="flex items-center gap-3">
              <img src="/brand/monte-cielo-logo.png" alt="" width="240" height="112" className="h-9 w-auto" />
              <p className="font-display text-lg font-medium text-ivory">{BRAND.name}</p>
            </div>
            <p className="mt-4 max-w-xs font-display text-xl italic text-[#edd3a1]">{BRAND.tagline}</p>
            <p className="mt-4 text-xs leading-relaxed text-ivory/55">
              {CONTACT.office.lines.join(', ')}
            </p>
            <div className="mt-6">
              <SocialIconLinks />
            </div>
          </div>
          <nav aria-label="Footer" className="lg:col-span-2 lg:col-start-6">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-brass-light">Explore</p>
            <ul className="mt-3 space-y-0.5 text-sm text-ivory/70">
              {NAV.home.map((item) => (
                <li key={item.id + (item.page ?? '')}><a {...linkTo(item.id, item.page ?? 'home')} className="nav-link inline-block transition hover:text-ivory">{item.label}</a></li>
              ))}
              <li><a {...linkTo('careers', 'home')} className="nav-link inline-block transition hover:text-ivory">Careers</a></li>
            </ul>
          </nav>
          <nav aria-label="Lot directory" className="lg:col-span-2">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-brass-light">Lot directory</p>
            <ul className="mt-3 space-y-0.5 text-sm text-ivory/70">
              <li><a {...linkTo('how-it-works', 'directory')} className="nav-link inline-block transition hover:text-ivory">How it works</a></li>
              <li><button type="button" onClick={go.directory} className="nav-link transition hover:text-ivory">Open the 3D grounds</button></li>
              <li><button type="button" onClick={() => go.finder('people')} className="nav-link transition hover:text-ivory">Find a loved one</button></li>
              <li><button type="button" onClick={() => go.block('N')} className="nav-link transition hover:text-ivory">Niche walls</button></li>
            </ul>
          </nav>
          <div className="lg:col-span-3">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-brass-light">Contact</p>
            <ul className="mt-4 space-y-2 text-sm text-ivory/70">
              {CONTACT.phones.map((phone) => (
                <li key={phone.tel}>
                  <a href={`tel:${phone.tel}`} className="tabular-nums transition hover:text-ivory">{phone.display}</a>
                  <span className="ml-2 text-xs text-ivory/40">{phone.label}</span>
                </li>
              ))}
              <li><a href={`mailto:${CONTACT.email}`} className="break-all transition hover:text-ivory">{CONTACT.email}</a></li>
            </ul>
            <a {...linkTo('location')} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#edd3a1] underline-offset-4 hover:underline">
              Get directions to the park <Arrow />
            </a>
          </div>
        </div>
        <div className="relative z-[2] mx-auto flex max-w-[1380px] flex-col justify-between gap-4 border-t border-white/10 px-4 pb-28 pt-6 text-xs text-ivory/50 sm:flex-row sm:items-center sm:px-8 sm:pb-6 sm:pr-32">
          <p>© {new Date().getFullYear()} {BRAND.company} · Lot data in the directory is a demo dataset.</p>
          <div className="flex items-center gap-6">
            <a href="#top" className="group inline-flex items-center gap-2 transition hover:text-ivory">
              Back to top
              <span className="grid h-8 w-8 place-items-center rounded-full border border-white/20 transition duration-500 group-hover:-translate-y-1 group-hover:border-brass-light">↑</span>
            </a>
          </div>
        </div>
      </footer>
      </div>
    </div>
  );
}
