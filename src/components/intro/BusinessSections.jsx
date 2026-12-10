import { Fragment, useEffect, useRef, useState } from 'react';
import { currency } from '../../lib/format';
import { MagneticButton, Reveal, RevealHeading, useInView, useTilt } from './motion';
import { AGENT, BOOKING_OPTIONS, BRAND, CONTACT, DIRECTIONS, PARK, PRODUCTS, PROMO, SERVICES, SOCIALS, isPromoActive } from './siteContent';

function Arrow({ className = '' }) {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`btn-arrow ${className}`}>
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

const ICON_PATHS = {
  lawn: 'M4 34h40M8 34c2-6 4-6 6 0M18 34c2-8 4-8 6 0M28 34c2-6 4-6 6 0M36 34c2-9 4-9 6 0M20 14h8v12h-8zM24 10v4',
  sprout: 'M24 38V22M24 22c0-7-5-11-12-11 0 7 5 11 12 11zM24 26c0-6 4-9 10-9 0 6-4 9-10 9zM10 38h28',
  tree: 'M24 40V28M24 8c-7 0-11 6-11 11 0 6 5 9 11 9s11-3 11-9c0-5-4-11-11-11zM14 40h20',
  house: 'M8 38h32M12 38V22l12-10 12 10v16M20 38v-9h8v9M24 18v4',
  temple: 'M6 38h36M8 34h32M10 18h28M12 18v16M20 18v16M28 18v16M36 18v16M8 18l16-9 16 9',
  wall: 'M6 38h36M8 10h32v28H8zM8 17h32M8 24h32M8 31h32M16 10v28M24 10v28M32 10v28',
  vault: 'M8 38h32M10 38V16a14 14 0 0 1 28 0v22M18 38V24h12v14M24 9v4',
  urn: 'M18 8h12M19 8c0 4-5 6-5 14 0 9 4 16 10 16s10-7 10-16c0-8-5-10-5-14M17 38h14M16 20h16',
};

/* ---------------- Promo bar ---------------- */

export function PromoBar({ onAvail }) {
  const [open, setOpen] = useState(true);
  if (!open || !isPromoActive()) return null;
  return (
    <div className="promo-bar relative z-50 bg-brass text-deep">
      <div className="mx-auto flex max-w-[1380px] items-center justify-center gap-3 px-10 py-2 text-center text-xs font-medium sm:text-sm">
        <span className="rounded-full bg-deep px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-[#edd3a1]">{PROMO.badge}</span>
        <span className="hidden sm:inline">{PROMO.text}</span>
        <span className="sm:hidden">{PROMO.short}</span>
        <button type="button" onClick={onAvail} className="group inline-flex items-center gap-1 font-semibold underline-offset-4 hover:underline">
          {PROMO.cta} <Arrow />
        </button>
      </div>
      <button
        type="button"
        onClick={() => setOpen(false)}
        aria-label="Dismiss promotion"
        className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-deep/70 transition hover:bg-deep/10 hover:text-deep"
      >
        ×
      </button>
    </div>
  );
}

/* ---------------- Products ---------------- */

/* How each product is pictured. Two have real imagery and take a wide tile; the rest get a large
   line drawing on their own tint. `lot` marks products the December "all memorial lots" promo may cover. */
const PRODUCT_LOOK = {
  'lawn-lot': { image: '/site/site-view.jpg', credit: 'The lawn blocks from above', wide: true, lot: true },
  'mini-garden': { tint: 'from-[#e4ecdf] to-[#f6f3ea]', ink: 'text-[#3f6b52]', lot: true },
  garden: { tint: 'from-[#d6e4d4] to-[#eef1e6]', ink: 'text-[#2f5c45]', lot: true },
  'mini-mausoleum': { tint: 'from-[#ece5d6] to-[#f8f5ee]', ink: 'text-[#7a6236]', lot: true },
  mausoleum: { tint: 'from-[#e3dccd] to-[#f5f1e8]', ink: 'text-[#6b5530]', lot: true },
  'columbary-vault': { image: '/intro/niche-wall.jpg', credit: 'A niche wall in the 3D directory', wide: true },
  'community-vault': { tint: 'from-[#dfe6e6] to-[#f3f5f2]', ink: 'text-[#3d5b5a]' },
  urns: { tint: 'from-[#e9e1e4] to-[#f7f3f2]', ink: 'text-[#6d4f5a]' },
};
const MESSENGER = SOCIALS.find((s) => s.id === 'messenger');

function LiveBadge({ live, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-forest shadow-sm backdrop-blur ${className}`}>
      <span className="relative flex h-2 w-2" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#87bfa7] opacity-70 motion-reduce:animate-none" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-[#4f9a7b]" />
      </span>
      <span className="tabular-nums">{live.open.toLocaleString()} open{live.from !== null ? ` · from ${currency.format(live.from)}` : ''}</span>
    </span>
  );
}

function ProductArt({ product, look, large = false }) {
  if (look.image) {
    return (
      <>
        <img src={look.image} alt="" loading="lazy" className="product-art-img absolute inset-0 h-full w-full object-cover" />
        <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-deep/70 via-deep/10 to-transparent" />
      </>
    );
  }
  return (
    <span aria-hidden="true" className={`absolute inset-0 grid place-items-center bg-gradient-to-br ${look.tint}`}>
      <span className="product-rings" />
      <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={large ? 0.9 : 1.05} strokeLinecap="round" strokeLinejoin="round" className={`product-draw relative ${look.ink} ${large ? 'h-40 w-40' : 'h-28 w-28'}`}>
        <path d={ICON_PATHS[product.icon]} pathLength="1" />
      </svg>
    </span>
  );
}

function ProductTile({ product, index, live, promo, onOpen }) {
  const look = PRODUCT_LOOK[product.id] ?? {};
  const tiltRef = useTilt(look.wide ? 3 : 6);
  return (
    <Reveal variant="up" delay={(index % 4) * 90} className={`h-full ${look.wide ? 'sm:col-span-2' : ''}`}>
      <article ref={tiltRef} className={`product-tile group relative flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-soft ${look.image ? 'has-image' : ''}`}>
        <span aria-hidden="true" className="tilt-glare z-[3]" />
        <div className={`relative overflow-hidden ${look.wide ? 'h-56 sm:h-64' : 'h-48'}`}>
          <ProductArt product={product} look={look} />
          <span className="absolute left-4 right-14 top-4 z-[2] flex flex-wrap gap-2">
            {live && <LiveBadge live={live} />}
            {promo && <span className="rounded-full bg-deep px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.12em] text-[#edd3a1]">December promo</span>}
          </span>
          <span className={`absolute right-5 top-4 z-[2] font-display text-sm tabular-nums ${look.image ? 'text-white/80' : 'text-ink/35'}`}>{String(index + 1).padStart(2, '0')}</span>
          {look.credit && <span className="absolute bottom-3 right-4 z-[2] text-[0.65rem] text-white/70">{look.credit}</span>}
        </div>
        <div className="flex flex-1 flex-col p-6">
          <h3 className="font-display text-2xl font-medium text-canopy sm:text-[1.7rem]">
            {/* The whole tile opens the details (stretched button). */}
            <button type="button" onClick={() => onOpen(product.id)} className="product-tile-open text-left">
              {product.name}
            </button>
          </h3>
          <p className={`mt-2 flex-1 text-sm leading-relaxed text-muted ${look.wide ? '' : 'line-clamp-2'}`}>{product.body}</p>
          <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
              {live?.from != null ? `From ${currency.format(live.from)}` : 'Price on request'}
            </span>
            <span aria-hidden="true" className="product-discover inline-flex items-center gap-2 text-sm font-semibold text-canopy">
              Discover
              <span className="grid h-8 w-8 place-items-center rounded-full bg-canopy text-ivory transition duration-500 group-hover:bg-brass group-hover:text-deep">
                <Arrow />
              </span>
            </span>
          </div>
        </div>
      </article>
    </Reveal>
  );
}

function ProductDialog({ product, live, promo, onClose, onPick, onExplore }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (product && !dialog.open) dialog.showModal();
    if (!product && dialog.open) dialog.close();
  }, [product]);
  const look = product ? PRODUCT_LOOK[product.id] ?? {} : {};
  const call = CONTACT.phones[0];

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(event) => { if (event.target === ref.current) ref.current.close(); }}
      aria-labelledby="product-dialog-title"
      className="product-dialog"
    >
      {product && (
        <div className="grid md:grid-cols-[1.05fr_1fr]">
          <div className="relative min-h-[220px] overflow-hidden md:min-h-[520px]">
            <ProductArt product={product} look={look} large />
            {look.credit && <span className="absolute bottom-4 left-5 text-xs text-white/80">{look.credit}</span>}
          </div>
          <div className="flex flex-col p-7 sm:p-9">
            <div className="flex items-start justify-between gap-4">
              <p className="eyebrow">Memorial products</p>
              <button type="button" onClick={() => ref.current.close()} aria-label="Close" className="-mr-2 -mt-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl text-muted transition hover:bg-paper hover:text-ink">×</button>
            </div>
            <h3 id="product-dialog-title" className="mt-2 font-display text-4xl font-medium text-canopy">{product.name}</h3>
            <p className="mt-3 text-base leading-relaxed text-muted">{product.body}</p>

            {live && (
              <div className="mt-6 rounded-2xl bg-paper p-4">
                <LiveBadge live={live} className="bg-white" />
                <p className="mt-2 text-xs text-muted">Live from the 3D directory: see each open space on the map, with its price.</p>
              </div>
            )}
            {promo && (
              <div className="mt-4 rounded-2xl border border-brass/30 bg-[#fbf5e8] p-4">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-brass">{PROMO.eyebrow}</p>
                <p className="mt-1 text-sm text-ink">{PROMO.text} Ask us whether it applies to {product.name.toLowerCase()}.</p>
              </div>
            )}

            <p className="mt-6 text-sm font-semibold text-ink">Our team can tell you about</p>
            <ul className="mt-2 grid gap-1.5 text-sm text-muted">
              {['Price and payment terms', 'What is available now', 'A visit to see it in person'].map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-brass" />{item}
                </li>
              ))}
            </ul>

            <div className="mt-auto flex flex-wrap gap-2.5 pt-8">
              <MagneticButton onClick={() => { ref.current.close(); onPick(product.id); }} className="primary-button btn-shine group">
                Inquire about {product.name} <Arrow />
              </MagneticButton>
              {live && (
                <button type="button" onClick={() => { ref.current.close(); onExplore(); }} className="secondary-button">View in 3D</button>
              )}
            </div>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {MESSENGER && <a href={MESSENGER.url} target="_blank" rel="noreferrer" className="font-semibold text-forest underline-offset-4 hover:underline">Message us<span className="sr-only"> on Messenger (opens in a new tab)</span></a>}
              <a href={`tel:${call.tel}`} className="font-semibold text-forest underline-offset-4 hover:underline">Call {call.display}</a>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}

export function ProductsSection({ live, onPick, onExploreLawn, onExploreNiche }) {
  const [openId, setOpenId] = useState(null);
  const promoOn = isPromoActive();
  const liveOf = (product) => (product.live ? live?.[product.live] : null);
  const exploreOf = (product) => (product.live === 'niche' ? onExploreNiche : onExploreLawn);
  const openProduct = PRODUCTS.find((p) => p.id === openId) ?? null;

  return (
    <section id="products" className="scroll-mt-16 border-b border-line bg-ivory py-24 sm:py-32">
      <div className="mx-auto max-w-[1380px] px-4 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <Reveal variant="fade"><p className="eyebrow">Memorial products</p></Reveal>
            <RevealHeading
              text="A resting place for every family"
              className="mt-2.5 font-display text-4xl font-medium leading-[1.06] text-canopy sm:text-6xl"
            />
          </div>
          <Reveal variant="blur" delay={250} className="max-w-md">
            <p className="text-sm leading-relaxed text-muted sm:text-base">
              Eight ways to remember, from a single lawn lot to a family mausoleum. Open any of them to see what’s available and how to reserve.
            </p>
          </Reveal>
        </div>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PRODUCTS.map((product, i) => (
            <ProductTile
              key={product.id}
              product={product}
              index={i}
              live={liveOf(product)}
              promo={promoOn && product.id === 'lawn-lot'}
              onOpen={setOpenId}
            />
          ))}
          <Reveal variant="up" delay={180} className="h-full sm:col-span-2">
            <div className="product-help relative flex h-full min-h-[240px] flex-col justify-between overflow-hidden rounded-3xl bg-deep p-7 text-ivory sm:p-8">
              <span aria-hidden="true" className="product-help-glow" />
              <div className="relative">
                <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.22em] text-brass-light">Not sure which fits?</p>
                <p className="mt-3 max-w-md font-display text-3xl font-medium leading-tight">Tell us about your family, and we’ll walk you through the options.</p>
              </div>
              <div className="relative mt-6 flex flex-wrap gap-3">
                <MagneticButton onClick={() => onPick('others')} className="btn-shine group inline-flex min-h-11 items-center gap-2 rounded-xl bg-brass px-5 py-2 text-sm font-semibold text-deep hover:bg-brass-light">
                  Talk to our team <Arrow />
                </MagneticButton>
                {MESSENGER && (
                  <a href={MESSENGER.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center rounded-xl border border-white/25 px-5 py-2 text-sm font-semibold transition hover:border-brass-light hover:bg-white/10">
                    Message us<span className="sr-only"> on Messenger (opens in a new tab)</span>
                  </a>
                )}
              </div>
            </div>
          </Reveal>
        </div>
      </div>

      <ProductDialog
        product={openProduct}
        live={openProduct ? liveOf(openProduct) : null}
        promo={openProduct && promoOn && PRODUCT_LOOK[openProduct.id]?.lot}
        onClose={() => setOpenId(null)}
        onPick={onPick}
        onExplore={openProduct ? exploreOf(openProduct) : () => {}}
      />
    </section>
  );
}

/* ---------------- Services ---------------- */

/* How each service is pictured on the stage: E-Libing with the real photo, the rest with line drawings. */
const SERVICE_LOOK = {
  'human-cremation': {
    tint: 'from-[#2a3f37] to-[#13261f]',
    draw: 'M24 5c-3.5 4.5-3.5 8 0 10.5 3.5-2.5 3.5-6 0-10.5zM19 18h10v22H19zM14 40h20M22 24h4',
    tag: 'Guidance at every step',
  },
  'pet-cremation': {
    tint: 'from-[#33402f] to-[#18251c]',
    draw: 'M11 24a3 4 0 1 0 6 0a3 4 0 1 0 -6 0M17 15a3 4 0 1 0 6 0a3 4 0 1 0 -6 0M25 15a3 4 0 1 0 6 0a3 4 0 1 0 -6 0M31 24a3 4 0 1 0 6 0a3 4 0 1 0 -6 0M16 37c0-6 4-10 8-10s8 4 8 10c0 3-4 4-8 3-4 1-8 0-8-3z',
    tag: 'For beloved pets',
  },
  interment: {
    tint: 'from-[#2c3b33] to-[#14231d]',
    draw: 'M16 40V19a8 8 0 0 1 16 0v21M10 40h28M21 23h6M24 20v8M6 40c2-3 4-3 6 0M36 40c2-3 4-3 6 0',
    tag: 'Arranged by our grounds team',
  },
  'e-libing': { image: '/site/elibing-camera.jpg', tag: 'Live online' },
};
const SERVICE_MS = 6000;

function ServiceStage({ service, index, onPick, compact = false }) {
  const look = SERVICE_LOOK[service.id] ?? {};
  const call = CONTACT.phones[0];
  return (
    <div key={service.id} className="service-stage relative flex h-full flex-col overflow-hidden rounded-[2rem] border border-white/10 bg-deep">
      <div className={`relative h-64 overflow-hidden sm:h-80 ${look.image ? '' : `bg-gradient-to-br ${look.tint}`}`}>
        {look.image ? (
          <>
            <img src={look.image} alt="" className="service-stage-img absolute inset-0 h-full w-full object-cover" />
            <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-deep via-deep/30 to-transparent" />
            <span aria-hidden="true" className="elibing-waves" />
          </>
        ) : (
          <span aria-hidden="true" className="absolute inset-0 grid place-items-center">
            <span className="service-halo" />
            <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round" className="service-draw relative h-40 w-40 text-[#edd3a1] sm:h-48 sm:w-48">
              <path d={look.draw} pathLength="1" />
            </svg>
          </span>
        )}
        <span className="absolute left-6 top-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-deep/60 px-3 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-[#edd3a1] backdrop-blur">
          {service.featured && (
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#e2685b] opacity-75 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#e2685b]" />
            </span>
          )}
          {look.tag}
        </span>
        <span aria-hidden="true" className="absolute right-6 top-4 font-display text-6xl font-light text-white/10 sm:text-7xl">0{index + 1}</span>
      </div>
      <div className="flex flex-1 flex-col p-7 sm:p-9">
        <h3 className={`service-stage-title font-display text-4xl font-normal text-ivory sm:text-5xl ${compact ? 'sr-only' : ''}`}>
          {service.featured ? <em className="text-[#edd3a1]">{service.name}</em> : service.name}
        </h3>
        <p className={`service-stage-body max-w-xl text-base leading-relaxed text-ivory/75 ${compact ? '' : 'mt-4'}`}>{service.body}</p>
        <div className="service-stage-actions mt-auto flex flex-wrap items-center gap-x-5 gap-y-3 pt-8">
          <MagneticButton
            onClick={() => onPick(service.id)}
            className="btn-shine group inline-flex min-h-12 items-center gap-2 rounded-xl bg-brass px-6 py-2.5 text-sm font-semibold text-deep hover:bg-brass-light"
          >
            {service.featured ? 'Arrange E-Libing' : `Inquire about ${service.name.toLowerCase()}`} <Arrow />
          </MagneticButton>
          {MESSENGER && (
            <a href={MESSENGER.url} target="_blank" rel="noreferrer" className="text-sm font-semibold text-ivory/80 underline-offset-4 transition hover:text-[#edd3a1] hover:underline">
              Message us<span className="sr-only"> on Messenger (opens in a new tab)</span>
            </a>
          )}
          <a href={`tel:${call.tel}`} className="text-sm font-semibold text-ivory/80 underline-offset-4 transition hover:text-[#edd3a1] hover:underline">Call {call.display}</a>
        </div>
      </div>
    </div>
  );
}

export function ServicesSection({ onPick }) {
  // E-Libing leads, as on the live site.
  const services = [...SERVICES].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const tabsRef = useRef([]);
  const sectionRef = useRef(null);
  const inView = useInView(sectionRef, { once: false });

  // Wide screens: tabs beside a stage. Narrow screens: an accordion, so the details open where you tap.
  const [wide, setWide] = useState(true);
  useEffect(() => {
    setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const media = window.matchMedia('(min-width: 1024px)');
    const update = () => setWide(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const cycling = auto && !reduced && wide;

  const choose = (index, focus = false) => {
    setAuto(false);
    setActive(index);
    if (focus) tabsRef.current[index]?.focus();
  };
  const onKeyDown = (event) => {
    if (!wide) return;
    const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    if (event.key in keys) {
      event.preventDefault();
      choose((active + keys[event.key] + services.length) % services.length, true);
    } else if (event.key === 'Home') { event.preventDefault(); choose(0, true); }
    else if (event.key === 'End') { event.preventDefault(); choose(services.length - 1, true); }
  };

  return (
    <section ref={sectionRef} id="services" className="grain relative scroll-mt-16 overflow-hidden bg-canopy py-24 text-ivory sm:py-32">
      <div aria-hidden="true" className="aurora aurora-a opacity-50" />
      <div className="relative z-[2] mx-auto max-w-[1380px] px-4 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <Reveal variant="fade"><p className="text-[0.6875rem] font-semibold uppercase tracking-[0.22em] text-brass-light">Services</p></Reveal>
            <RevealHeading
              text="Care that continues beyond the farewell"
              className="mt-2.5 font-display text-4xl font-medium leading-[1.06] sm:text-6xl"
            />
          </div>
          <Reveal variant="blur" delay={250} className="max-w-md">
            <p className="text-sm leading-relaxed text-ivory/70 sm:text-base">
              From cremation to interment, our team arranges every service with care, and family abroad can join online.
            </p>
          </Reveal>
        </div>

        <div className="mt-14 grid gap-6 lg:grid-cols-12 lg:gap-10" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          <Reveal variant="left" className="lg:col-span-5 lg:self-center">
            <div {...(wide ? { role: 'tablist', 'aria-orientation': 'vertical', 'aria-label': 'Services' } : {})} onKeyDown={onKeyDown} className="flex flex-col">
              {services.map((service, i) => {
                const on = i === active;
                const a11y = wide
                  ? { role: 'tab', 'aria-selected': on, 'aria-controls': 'service-panel', tabIndex: on ? 0 : -1 }
                  : { 'aria-expanded': on, 'aria-controls': `service-panel-${service.id}` };
                return (
                  <Fragment key={service.id}>
                  <button
                    ref={(el) => { tabsRef.current[i] = el; }}
                    type="button"
                    id={`service-tab-${service.id}`}
                    {...a11y}
                    onClick={() => choose(i)}
                    className={`service-tab group relative border-t border-white/10 py-6 text-left last:border-b ${on ? 'is-active' : ''}`}
                  >
                    <span className="flex items-baseline gap-5">
                      <span className={`font-display text-lg tabular-nums transition-colors duration-500 ${on ? 'text-brass-light' : 'text-ivory/35'}`}>0{i + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className={`block font-display text-3xl font-normal transition duration-500 sm:text-[2.3rem] ${on ? 'translate-x-1 text-ivory' : 'text-ivory/50 group-hover:text-ivory/80'}`}>
                          {service.name}
                        </span>
                      </span>
                      <span aria-hidden="true" className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border transition duration-500 ${on ? 'border-brass-light bg-brass-light text-deep' : 'border-white/15 text-ivory/50 group-hover:border-white/40'} ${!wide && on ? 'rotate-90' : ''}`}>
                        <Arrow />
                      </span>
                    </span>
                    {on && cycling && (
                      <span
                        aria-hidden="true"
                        key={`${active}-progress`}
                        className="service-progress"
                        style={{ animationDuration: `${SERVICE_MS}ms`, animationPlayState: paused || !inView ? 'paused' : 'running' }}
                        onAnimationEnd={() => setActive((a) => (a + 1) % services.length)}
                      />
                    )}
                  </button>
                  {!wide && on && (
                    <div id={`service-panel-${service.id}`} role="region" aria-labelledby={`service-tab-${service.id}`} className="pb-6">
                      <ServiceStage service={service} index={i} onPick={onPick} compact />
                    </div>
                  )}
                  </Fragment>
                );
              })}
            </div>
          </Reveal>

          {wide && (
            <Reveal variant="clip" delay={150} className="lg:col-span-7">
              <div id="service-panel" role="tabpanel" aria-labelledby={`service-tab-${services[active].id}`} className="h-full">
                <ServiceStage service={services[active]} index={active} onPick={onPick} />
              </div>
            </Reveal>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---------------- Sales agent recruitment ---------------- */

export function AgentBand() {
  const mail = `mailto:${CONTACT.email}?subject=${encodeURIComponent('Sales agent application')}`;
  return (
    <section id="careers" aria-labelledby="agent-heading" className="scroll-mt-16 border-y border-line bg-ivory">
      <div className="mx-auto grid max-w-[1380px] items-center gap-10 px-4 py-20 sm:px-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Reveal variant="clip" className="mb-10 overflow-hidden rounded-3xl">
            <img src="/site/sales-agents.jpg" alt="Monte Cielo sales agents on the grounds" className="aspect-[16/8] w-full object-cover object-[30%_40%] transition duration-[1.6s] hover:scale-105" loading="lazy" />
          </Reveal>
          <Reveal variant="fade"><p className="eyebrow">Careers</p></Reveal>
          <RevealHeading
            id="agent-heading"
            text="Be a sales agent with purpose"
            className="mt-2.5 font-display text-4xl font-medium leading-[1.06] text-canopy sm:text-5xl"
          />
          <Reveal variant="blur" delay={200}>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted">{AGENT.body}</p>
          </Reveal>
        </div>
        <div className="lg:col-span-5">
          <ul className="space-y-3">
            {AGENT.perks.map((perk, i) => (
              <Reveal as="li" key={perk} variant="left" delay={i * 100} className="flex items-center gap-4 rounded-2xl border border-line bg-white px-5 py-4">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brass-soft text-brass">✦</span>
                <span className="font-medium text-ink">{perk}</span>
              </Reveal>
            ))}
          </ul>
          <Reveal variant="up" delay={350}>
            <a href={mail} className="primary-button btn-shine group mt-5 w-full">
              Apply as a sales agent <Arrow />
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Book with us + contact ---------------- */

function BookingForm({ request }) {
  const [selected, setSelected] = useState(() => new Set());
  const [sent, setSent] = useState(null);

  useEffect(() => {
    if (!request) return;
    setSent(null);
    setSelected((prev) => new Set(prev).add(request.id));
  }, [request]);

  function toggle(id) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  if (sent) {
    const labels = BOOKING_OPTIONS.filter((o) => sent.interests.includes(o.id)).map((o) => o.label);
    const body = [
      `Name: ${sent.name}`,
      `Phone: ${sent.phone}`,
      sent.email && `Email: ${sent.email}`,
      sent.date && `Preferred visit: ${sent.date}`,
      labels.length && `Interested in: ${labels.join(', ')}`,
      '',
      sent.message,
    ].filter((line) => line !== false && line !== undefined && line !== '').join('\n');
    const mail = `mailto:${CONTACT.email}?subject=${encodeURIComponent(`Booking request — ${sent.name}`)}&body=${encodeURIComponent(body)}`;
    return (
      <div role="status" className="animate-rise rounded-3xl border border-line bg-white p-8 shadow-soft sm:p-10">
        <svg aria-hidden="true" width="56" height="56" viewBox="0 0 56 56" fill="none" className="text-forest">
          <circle className="tick-circle" cx="28" cy="28" r="25" stroke="currentColor" strokeWidth="2" />
          <path className="tick-mark" d="M18 29l7 7 13-15" stroke="#a8844b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <p className="eyebrow mt-5">Request ready</p>
        <h3 className="mt-2 font-display text-3xl font-medium text-canopy">Thank you, {sent.name.split(' ')[0]}</h3>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Online submissions are not connected yet in this preview. Send your request by email in one tap, or call our sales office directly.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={mail} className="primary-button btn-shine group">Email my request <Arrow /></a>
          <a href={`tel:${CONTACT.phones[0].tel}`} className="secondary-button">Call {CONTACT.phones[0].display}</a>
        </div>
        <button type="button" onClick={() => setSent(null)} className="mt-5 text-sm font-semibold text-forest underline-offset-4 hover:underline">
          Edit request
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget));
        setSent({ ...data, interests: [...selected] });
      }}
      className="rounded-3xl border border-line bg-white p-6 shadow-soft transition duration-500 focus-within:shadow-float sm:p-9"
    >
      <p className="eyebrow">Book with us</p>
      <h3 className="mt-1.5 font-display text-3xl font-medium text-canopy">Inquire or schedule a visit</h3>
      <p className="mt-2 text-sm text-muted">Tell us what you’re looking for — our sales team will get back to you as soon as possible.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-ink">
          Full name
          <input name="name" className="field mt-1.5 w-full" placeholder="e.g. Elena Santos" required maxLength={100} autoComplete="name" />
        </label>
        <label className="block text-sm font-medium text-ink">
          Phone number
          <input name="phone" type="tel" className="field mt-1.5 w-full" placeholder="e.g. 0917 000 0000" required maxLength={30} autoComplete="tel" />
        </label>
        <label className="block text-sm font-medium text-ink">
          Email <span className="font-normal text-muted">(optional)</span>
          <input name="email" type="email" className="field mt-1.5 w-full" placeholder="name@example.com" maxLength={150} autoComplete="email" />
        </label>
        <label className="block text-sm font-medium text-ink">
          Preferred visit date <span className="font-normal text-muted">(optional)</span>
          <input name="date" type="date" className="field mt-1.5 w-full" />
        </label>
      </div>

      <fieldset className="mt-5">
        <legend className="text-sm font-medium text-ink">Interested in</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {BOOKING_OPTIONS.map((option) => {
            const on = selected.has(option.id);
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(option.id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition duration-300 ${
                  on ? 'border-canopy bg-canopy text-ivory shadow-soft' : 'border-line bg-paper text-muted hover:border-[#d3ccbc] hover:text-ink'
                }`}
              >
                {on && <span aria-hidden="true" className="mr-1">✓</span>}
                {option.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <label className="mt-5 block text-sm font-medium text-ink">
        Message
        <textarea
          name="message"
          rows={3}
          maxLength={1500}
          className="field mt-1.5 w-full resize-none"
          placeholder="Questions, preferred section, or anything we should know."
        />
      </label>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <span className="text-xs text-muted">Prefer to talk? Call {CONTACT.phones[0].display}</span>
        <button type="submit" className="primary-button btn-shine group">Send request <Arrow /></button>
      </div>
    </form>
  );
}

export function BookingSection({ request }) {
  return (
    <section id="book" className="mx-auto max-w-[1380px] scroll-mt-16 px-4 py-24 sm:px-8 sm:py-32">
      <div className="grid items-start gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Reveal variant="fade"><p className="eyebrow">Contact</p></Reveal>
          <RevealHeading
            text="Plan quietly, at your own pace"
            className="mt-2.5 font-display text-4xl font-medium leading-[1.06] text-canopy sm:text-5xl"
          />
          <Reveal variant="blur" delay={200}>
            <p className="mt-4 text-base leading-relaxed text-muted">
              Visit our sales office, call us, or send a request — we’ll help you choose a lot, arrange a service, or tour the grounds.
            </p>
          </Reveal>

          <Reveal variant="up" delay={250}>
            <div className="mt-8 divide-y divide-line rounded-3xl border border-line bg-white">
              <div className="p-6">
                <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-brass">{CONTACT.office.label}</p>
                <address className="mt-2 not-italic leading-relaxed text-ink">
                  {CONTACT.office.lines.map((line) => <span key={line} className="block">{line}</span>)}
                </address>
              </div>
              <div className="p-6">
                <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-brass">Call or email</p>
                <ul className="mt-2 space-y-1.5">
                  {CONTACT.phones.map((phone) => (
                    <li key={phone.tel}>
                      <a href={`tel:${phone.tel}`} className="group inline-flex items-baseline gap-3 text-ink transition hover:text-forest">
                        <span className="w-16 text-xs text-muted">{phone.label}</span>
                        <span className="font-semibold tabular-nums underline-offset-4 group-hover:underline">{phone.display}</span>
                      </a>
                    </li>
                  ))}
                  <li>
                    <a href={`mailto:${CONTACT.email}`} className="group inline-flex items-baseline gap-3 break-all text-ink transition hover:text-forest">
                      <span className="w-16 shrink-0 text-xs text-muted">Email</span>
                      <span className="font-semibold underline-offset-4 group-hover:underline">{CONTACT.email}</span>
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </Reveal>
        </div>
        <Reveal variant="up" delay={150} className="lg:col-span-7">
          <BookingForm request={request} />
        </Reveal>
      </div>
    </section>
  );
}

/* ---------------- Location ---------------- */

export function LocationSection() {
  return (
    <section id="location" aria-labelledby="location-heading" className="scroll-mt-16 bg-paper pb-24 sm:pb-32">
      <div className="mx-auto max-w-[1380px] px-4 sm:px-8">
        <Reveal variant="clip">
          <div className="relative overflow-hidden rounded-[2rem] border border-line bg-deep shadow-float">
            <iframe
              title={`Satellite map of ${BRAND.name}`}
              src={DIRECTIONS.embed}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="block h-[460px] w-full border-0 grayscale-[25%] sm:h-[540px]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-deep/85 via-deep/30 to-transparent" />
            <div className="absolute inset-x-4 bottom-4 sm:inset-x-auto sm:bottom-8 sm:left-8 sm:max-w-md">
              <div className="rounded-3xl border border-white/15 bg-deep/80 p-6 text-ivory backdrop-blur-xl sm:p-7">
                <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.22em] text-brass-light">{PARK.label}</p>
                <h2 id="location-heading" className="mt-2 font-display text-3xl font-medium leading-tight sm:text-4xl">Find us in {PARK.city}</h2>
                <p className="mt-2 text-sm text-ivory/70">
                  The pin marks the chapel roundabout. Enter from the main road through the gate to the north.
                </p>
                <p className="mt-1 font-mono text-[0.7rem] text-ivory/50">{PARK.lat.toFixed(5)}° N, {PARK.lng.toFixed(5)}° E</p>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  <a href={DIRECTIONS.google} target="_blank" rel="noreferrer" className="btn-shine group inline-flex min-h-11 items-center gap-2 rounded-xl bg-ivory px-4 py-2 text-sm font-semibold text-canopy transition hover:bg-brass-soft">
                    Google Maps <Arrow />
                  </a>
                  <a href={DIRECTIONS.waze} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/25 px-4 py-2 text-sm font-semibold transition hover:border-brass-light hover:bg-white/10">
                    Waze
                  </a>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
