import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion, useScrollProgress } from './motion';
import { BRAND, PROMO, isPromoActive } from './siteContent';

const SLIDE_MS = 7000;

/* The live site's opening slides, with its photos (public/site/). */
const ALL_SLIDES = [
  {
    id: 'welcome',
    image: '/site/chapel-front.jpg',
    alt: 'The Monte Cielo chapel on a clear day',
    eyebrow: 'General Santos City',
    title: BRAND.name,
    body: BRAND.tagline,
    cta: { label: 'Inquire now', action: 'book' },
    secondary: { label: 'Find a loved one', action: 'finder' },
    logo: true,
  },
  {
    id: 'anniversary',
    image: '/site/anniversary.jpg',
    alt: 'Monte Cielo 15th anniversary: celebrating 15 years of honoring life’s memories',
    graphic: true,
    eyebrow: '15th anniversary',
    title: 'Fifteen years of honoring life’s memories',
  },
  {
    id: 'e-libing',
    image: '/site/elibing-camera.jpg',
    alt: 'A camera filming a service inside the chapel',
    eyebrow: 'E-Libing',
    title: 'Honor them, even from afar',
    body: 'Share precious moments with family abroad — services can be joined online.',
    cta: { label: 'Arrange E-Libing', action: 'e-libing' },
  },
  {
    id: 'promo',
    image: '/site/site-view.jpg',
    alt: 'Aerial view of the Monte Cielo lawn blocks',
    eyebrow: PROMO.eyebrow,
    title: PROMO.title,
    body: PROMO.body,
    cta: { label: PROMO.cta, action: 'book' },
    secondary: { label: 'See open lots in 3D', action: 'directory' },
  },
  {
    id: 'agents',
    image: '/site/sales-agents.jpg',
    alt: 'Two Monte Cielo sales agents on the grounds',
    eyebrow: 'Careers',
    title: 'Be a sales agent now',
    body: 'Competitive commissions, extensive training, and a career that makes a lasting difference for families.',
    cta: { label: 'Learn more', action: 'agents' },
  },
];

// The promo slide disappears once the promo has ended.
const SLIDES = ALL_SLIDES.filter((slide) => slide.id !== 'promo' || isPromoActive());

function Chevron({ dir }) {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={dir === 'prev' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
    </svg>
  );
}

/**
 * Full-screen opening carousel. `onAction(action)` receives the slide CTA's action:
 * book | finder | directory | agents | a product or service id.
 */
export default function HeroCarousel({ ready, onAction }) {
  const reduced = usePrefersReducedMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const rootRef = useRef(null);
  const touch = useRef(null);
  useScrollProgress(rootRef, { mode: 'exit', disabled: reduced });

  const autoplay = ready && !reduced;
  const running = autoplay && !paused && !hidden;

  // Pause while the tab is hidden or the carousel has scrolled out of view.
  useEffect(() => {
    const el = rootRef.current;
    const io = new IntersectionObserver(([entry]) => setHidden(!entry.isIntersecting || document.hidden));
    io.observe(el);
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const go = (index) => setActive((index + SLIDES.length) % SLIDES.length);

  return (
    <section
      ref={rootRef}
      aria-roledescription="carousel"
      aria-label={`${BRAND.name} highlights`}
      className="hero-carousel relative h-[calc(100dvh-4.5rem)] min-h-[560px] overflow-hidden bg-deep text-ivory"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setPaused(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false); }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') go(active - 1);
        if (e.key === 'ArrowRight') go(active + 1);
      }}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touch.current === null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 50) go(active + (dx < 0 ? 1 : -1));
        touch.current = null;
      }}
    >
      {SLIDES.map((slide, index) => {
        const isActive = index === active;
        return (
          <div
            key={slide.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${SLIDES.length}: ${slide.title}`}
            aria-hidden={!isActive}
            inert={isActive ? undefined : ''}
            className={`hero-slide absolute inset-0 ${isActive ? 'is-active' : ''} ${isActive && ready ? 'is-shown' : ''}`}
          >
            <div className="hero-slide-media absolute inset-0">
              {/* A graphic carries its own text, so it is shown whole over a blurred copy of itself. */}
              {slide.graphic && (
                <img src={slide.image} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover blur-2xl brightness-75" loading="lazy" />
              )}
              <img
                src={slide.image}
                alt={slide.alt}
                className={`relative h-full w-full ${slide.graphic ? 'object-contain' : 'object-cover'}`}
                fetchpriority={index === 0 ? 'high' : 'low'}
                loading={index === 0 ? 'eager' : 'lazy'}
              />
            </div>
            <div
              aria-hidden="true"
              className={`absolute inset-0 ${slide.graphic
                ? 'bg-gradient-to-t from-deep/70 via-transparent to-transparent'
                : 'bg-[radial-gradient(ellipse_at_center,rgba(14,34,29,0.35),rgba(14,34,29,0.75))]'}`}
            />

            <div
              className={`relative z-[2] mx-auto flex h-full max-w-[1380px] flex-col px-6 pb-28 sm:px-10 ${
                slide.graphic ? 'items-center justify-end text-center' : 'items-center justify-center text-center'
              }`}
            >
              {slide.logo && (
                <img src="/site/logo-mark.png" alt="" width="962" height="409" className="cap cap-logo mb-6 h-auto w-[min(46vw,320px)] drop-shadow-[0_12px_40px_rgba(0,0,0,0.45)]" style={{ '--d': '0ms' }} />
              )}
              <p className={`cap text-[0.6875rem] font-semibold uppercase tracking-[0.3em] text-[#edd3a1] ${slide.graphic ? 'sr-only' : ''}`} style={{ '--d': '150ms' }}>
                {slide.eyebrow}
              </p>
              {index === 0 ? (
                <h1 className="cap mt-4 max-w-4xl font-display text-[2.6rem] font-normal leading-[1.02] tracking-[-0.02em] drop-shadow-[0_4px_30px_rgba(0,0,0,0.35)] sm:text-6xl lg:text-[5.25rem]" style={{ '--d': '280ms' }}>
                  {slide.title}
                </h1>
              ) : (
                <h2 className={`cap mt-4 max-w-3xl font-display font-normal leading-[1.04] tracking-[-0.02em] drop-shadow-[0_4px_30px_rgba(0,0,0,0.35)] ${slide.graphic ? 'sr-only' : 'text-[2.4rem] sm:text-6xl lg:text-7xl'}`} style={{ '--d': '280ms' }}>
                  {slide.title}
                </h2>
              )}
              {slide.body && (
                <p className={`cap mt-5 max-w-2xl text-base leading-relaxed text-ivory/85 sm:text-xl ${index === 0 ? 'font-display italic sm:text-2xl' : ''}`} style={{ '--d': '420ms' }}>
                  {slide.body}
                </p>
              )}
              {slide.cta && (
              <div className="cap mt-8 flex flex-wrap items-center justify-center gap-3" style={{ '--d': '560ms' }}>
                <button
                  type="button"
                  onClick={() => onAction(slide.cta.action)}
                  className="btn-shine group inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#1f8a4c] px-6 py-3 text-sm font-semibold text-white shadow-[0_12px_30px_-10px_rgba(31,138,76,0.8)] transition hover:bg-[#23a058]"
                >
                  {slide.cta.label}
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="btn-arrow"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
                </button>
                {slide.secondary && (
                  <button
                    type="button"
                    onClick={() => onAction(slide.secondary.action)}
                    className="inline-flex min-h-12 items-center rounded-xl border border-white/40 bg-white/5 px-6 py-3 text-sm font-semibold backdrop-blur-sm transition hover:border-white hover:bg-white/15"
                  >
                    {slide.secondary.label}
                  </button>
                )}
              </div>
              )}
            </div>
          </div>
        );
      })}

      <button
        type="button"
        onClick={() => go(active - 1)}
        aria-label="Previous slide"
        className="hero-arrow absolute left-3 top-1/2 z-10 hidden -translate-y-1/2 sm:grid sm:left-6"
      >
        <Chevron dir="prev" />
      </button>
      <button
        type="button"
        onClick={() => go(active + 1)}
        aria-label="Next slide"
        className="hero-arrow absolute right-3 top-1/2 z-10 hidden -translate-y-1/2 sm:grid sm:right-6"
      >
        <Chevron dir="next" />
      </button>

      <div className="absolute inset-x-0 bottom-8 z-10 flex items-center justify-center gap-2.5">
        {SLIDES.map((slide, index) => (
          <button
            key={slide.id}
            type="button"
            onClick={() => go(index)}
            aria-label={`Show slide ${index + 1}: ${slide.title}`}
            aria-current={index === active ? 'true' : undefined}
            className="group relative h-6 w-10 sm:w-14"
          >
            <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 overflow-hidden rounded-full bg-white/30 transition group-hover:bg-white/50">
              {index === active && (
                <span
                  key={`${slide.id}-${active}`}
                  className={`hero-dot-fill absolute inset-0 origin-left rounded-full bg-white ${autoplay ? 'is-running' : ''}`}
                  style={{ animationDuration: `${SLIDE_MS}ms`, animationPlayState: running ? 'running' : 'paused' }}
                  onAnimationEnd={() => go(active + 1)}
                />
              )}
            </span>
          </button>
        ))}
      </div>

      <a href="#find" className="scroll-cue absolute bottom-8 right-8 z-10 hidden text-[0.65rem] font-semibold uppercase tracking-[0.3em] text-ivory/60 transition hover:text-ivory lg:inline-flex">
        <span className="scroll-cue-line" />
        Scroll
      </a>
    </section>
  );
}
