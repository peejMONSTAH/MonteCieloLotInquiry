import { useEffect, useRef, useState } from 'react';
import { Reveal, RevealHeading, usePrefersReducedMotion, useScrollProgress, useSpotlight, useTilt } from './motion';
import { CONTACT, INSTAGRAM_POSTS, SOCIALS } from './siteContent';
import FEED from './socialFeed.json';

const byId = Object.fromEntries(SOCIALS.map((s) => [s.id, s]));

/* ---------------- Brand icons ---------------- */

export function SocialIcon({ id, size = 20, className = '' }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true, className };
  if (id === 'facebook') {
    return (
      <svg {...common} fill="currentColor">
        <path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.43c0-3.01 1.79-4.67 4.53-4.67 1.31 0 2.69.24 2.69.24v2.95h-1.51c-1.49 0-1.96.93-1.96 1.88v2.25h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z" />
      </svg>
    );
  }
  if (id === 'instagram') {
    return (
      <svg {...common} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
        <circle cx="12" cy="12" r="4.3" />
        <circle cx="17.4" cy="6.6" r="0.9" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (id === 'messenger') {
    return (
      <svg {...common} fill="currentColor">
        <path d="M12 2C6.36 2 2 6.13 2 11.7c0 2.91 1.19 5.44 3.14 7.17.16.14.26.35.27.57l.05 1.78c.02.57.6.94 1.12.71l1.99-.88c.17-.07.36-.09.53-.04.91.25 1.88.39 2.9.39 5.64 0 10-4.13 10-9.7S17.64 2 12 2zm6 7.46l-2.94 4.66c-.47.74-1.47.93-2.17.4l-2.34-1.75a.6.6 0 0 0-.72 0l-3.16 2.4c-.42.32-.97-.18-.69-.63l2.94-4.66c.47-.74 1.47-.93 2.17-.4l2.34 1.75a.6.6 0 0 0 .72 0l3.16-2.4c.42-.32.97.18.69.63z" />
      </svg>
    );
  }
  if (id === 'phone') {
    return (
      <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
      </svg>
    );
  }
  return null;
}

/* ---------------- Compact icon row (header, footer) ---------------- */

export function SocialIconLinks({ ids = ['facebook', 'instagram', 'messenger'], variant = 'dark', size = 'md' }) {
  const box = size === 'sm' ? 'h-8 w-8' : 'h-11 w-11';
  return (
    <ul className="flex items-center gap-2">
      {ids.map((id) => {
        const s = byId[id];
        return (
          <li key={id}>
            <a
              href={s.url}
              target="_blank"
              rel="noreferrer"
              aria-label={`${s.name} — ${s.handle} (opens in a new tab)`}
              className={`social-chip social-chip--${id} ${variant === 'light' ? 'is-light' : ''} ${box}`}
            >
              <SocialIcon id={id} size={size === 'sm' ? 15 : 18} />
            </a>
          </li>
        );
      })}
    </ul>
  );
}

/* ---------------- Community section ---------------- */

const MOSAIC = [
  { src: '/site/chapel-front.jpg', alt: 'The Monte Cielo chapel' },
  { src: '/site/site-view.jpg', alt: 'Aerial view of the lawn blocks' },
  { src: '/site/anniversary.jpg', alt: 'Monte Cielo 15th anniversary' },
  { src: '/site/elibing-camera.jpg', alt: 'Filming a service in the chapel for E-Libing' },
  { src: '/intro/aerial.jpg', alt: 'The grounds in the 3D lot directory' },
  { src: '/site/sales-agents.jpg', alt: 'Monte Cielo sales agents' },
];

const ago = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
function timeAgo(iso) {
  const days = Math.round((Date.parse(iso) - Date.now()) / 86_400_000);
  if (days > -1) return 'today';
  if (days > -7) return ago.format(days, 'day');
  if (days > -30) return ago.format(Math.round(days / 7), 'week');
  if (days > -365) return ago.format(Math.round(days / 30), 'month');
  return ago.format(Math.round(days / 365), 'year');
}

function PostBadge({ type }) {
  if (type === 'image') return null;
  return (
    <span className="post-badge" aria-hidden="true">
      {type === 'video'
        ? <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
        : <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M4 16V6a2 2 0 0 1 2-2h10" /></svg>}
    </span>
  );
}

/* Latest posts inside a platform card: three thumbnails, the newest caption and when it was posted. */
function CardPosts({ posts, social }) {
  const latest = posts[0];
  return (
    <span className="relative z-[3] mt-7 block">
      <span className="flex items-baseline justify-between gap-3 text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-ivory/55">
        <span>Latest posts</span>
        <span className="normal-case tracking-normal text-ivory/45">{timeAgo(latest.date)}</span>
      </span>
      <span className="mt-3 grid grid-cols-3 gap-2">
        {posts.slice(0, 3).map((post, i) => (
          <a
            key={post.id}
            href={post.url}
            target="_blank"
            rel="noreferrer"
            className="card-post"
            style={{ '--i': i }}
            aria-label={`${social.name} post from ${timeAgo(post.date)}${post.caption ? `: ${post.caption.slice(0, 80)}` : ''} (opens in a new tab)`}
          >
            <img src={post.image} alt="" loading="lazy" />
            <PostBadge type={post.type} />
          </a>
        ))}
      </span>
      {latest.caption && <span className="mt-3 line-clamp-2 block text-sm leading-relaxed text-ivory/70">{latest.caption}</span>}
    </span>
  );
}

function PlatformCard({ social, index }) {
  const tiltRef = useTilt(5);
  const glowRef = useSpotlight();
  const posts = FEED[social.id] ?? [];
  return (
    <Reveal variant="up" delay={index * 140}>
      {/* The whole card opens the profile (stretched link); post thumbnails sit above it as their own links. */}
      <div ref={(el) => { tiltRef.current = el; glowRef.current = el; }} className={`platform-card platform-card--${social.id} group`}>
        <span aria-hidden="true" className="platform-card-border" />
        <span aria-hidden="true" className="platform-card-glow" />
        <span className="relative z-[2] flex h-full flex-col">
          <span className="flex items-start justify-between">
            <span className={`platform-icon platform-icon--${social.id}`}>
              <SocialIcon id={social.id} size={30} />
            </span>
            <span className="platform-arrow" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17L17 7M9 7h8v8" /></svg>
            </span>
          </span>
          {posts.length > 0 && <CardPosts posts={posts} social={social} />}
          <span className={`mt-auto ${posts.length ? 'pt-6' : 'pt-10'}`}>
            <span className="block text-[0.6875rem] font-semibold uppercase tracking-[0.24em] text-ivory/55">{social.name}</span>
            <a
              href={social.url}
              target="_blank"
              rel="noreferrer"
              className="platform-card-link mt-2 block overflow-hidden text-ellipsis whitespace-nowrap font-display text-[clamp(1.05rem,4.6vw,1.45rem)] font-medium text-ivory sm:text-[clamp(1.05rem,1.55vw,1.45rem)]"
              title={social.handle}
            >
              {social.handle}
              <span className="sr-only"> on {social.name} (opens in a new tab)</span>
            </a>
            {!posts.length && <span className="mt-2 block text-sm leading-relaxed text-ivory/65">{social.blurb}</span>}
            <span aria-hidden="true" className="platform-cta mt-6 inline-flex items-center gap-2 text-sm font-semibold">
              {social.cta}
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="btn-arrow"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
            </span>
          </span>
        </span>
      </div>
    </Reveal>
  );
}

/* Recent Instagram posts through Instagram's official embeds, in a swipeable rail. Each embed reports
   its height with a MEASURE message; until then the frame uses the typical size of a square post. */
function InstagramRail({ codes, profile }) {
  const railRef = useRef(null);
  const [heights, setHeights] = useState({});
  const [edge, setEdge] = useState({ start: true, end: false });

  useEffect(() => {
    const onMessage = (event) => {
      if (event.origin !== 'https://www.instagram.com' || !railRef.current) return;
      let data = event.data;
      if (typeof data === 'string') { try { data = JSON.parse(data); } catch { return; } }
      const height = data?.type === 'MEASURE' && Number(data.details?.height);
      if (!height) return;
      const frame = [...railRef.current.querySelectorAll('iframe')].find((f) => f.contentWindow === event.source);
      if (frame) setHeights((h) => (h[frame.dataset.code] === height ? h : { ...h, [frame.dataset.code]: height }));
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const onScroll = () => {
    const el = railRef.current;
    setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  };
  const page = (dir) => {
    const el = railRef.current;
    const step = el.querySelector('.ig-embed')?.offsetWidth ?? el.clientWidth;
    el.scrollBy({ left: dir * (step + 16), behavior: 'smooth' });
  };

  return (
    <div className="ig-rail-wrap">
      <div className="flex items-center justify-between gap-4 px-1">
        <p className="flex items-center gap-2.5 text-[0.6875rem] font-semibold uppercase tracking-[0.24em] text-ivory/60">
          <span className="relative flex h-2 w-2" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#dd2a7b] opacity-70 motion-reduce:animate-none" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#dd2a7b]" />
          </span>
          Latest on Instagram
        </p>
        <div className="flex gap-2">
          <button type="button" className="ig-rail-arrow" onClick={() => page(-1)} disabled={edge.start} aria-label="Previous posts">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
          <button type="button" className="ig-rail-arrow" onClick={() => page(1)} disabled={edge.end} aria-label="Next posts">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6" /></svg>
          </button>
        </div>
      </div>
      <div ref={railRef} onScroll={onScroll} className={`ig-rail ${edge.end ? 'is-end' : ''}`} role="list" aria-label={`Recent posts by ${profile.handle} on Instagram`}>
        {codes.map((code, i) => (
          <div key={code} role="listitem" className="ig-embed" style={{ '--i': i }}>
            <iframe
              data-code={code}
              src={`https://www.instagram.com/p/${code}/embed/`}
              title={`Instagram post ${i + 1} of ${codes.length} by ${profile.handle}`}
              loading="lazy"
              scrolling="no"
              allowtransparency="true"
              style={heights[code] ? { height: heights[code], aspectRatio: 'auto' } : undefined}
            />
          </div>
        ))}
        <a href={profile.url} target="_blank" rel="noreferrer" role="listitem" className="ig-embed ig-embed--cta" style={{ '--i': codes.length }}>
          <SocialIcon id="instagram" size={40} />
          <span className="mt-4 font-display text-2xl font-medium leading-tight">See every post</span>
          <span className="mt-1.5 max-w-full truncate text-sm text-white/80">{profile.handle}</span>
          <span className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#9b1f62]">
            Follow us
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
          </span>
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </div>
    </div>
  );
}

export function SocialSection() {
  const mosaicRef = useRef(null);
  const reduced = usePrefersReducedMotion();
  useScrollProgress(mosaicRef, { disabled: reduced });
  const instagram = byId.instagram;
  const messenger = byId.messenger;
  // Real Instagram posts once `npm run sync:social` has run; site photos until then.
  const mosaic = FEED.instagram.length
    ? FEED.instagram.slice(0, 6).map((p) => ({ src: p.image, url: p.url, caption: p.caption, date: p.date, type: p.type }))
    : MOSAIC;

  return (
    <section id="community" aria-labelledby="community-heading" className="grain relative scroll-mt-16 overflow-hidden bg-deep py-24 text-ivory sm:py-32">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="social-orb social-orb--a" />
        <div className="social-orb social-orb--b" />
        <div className="social-orb social-orb--c" />
      </div>

      <div className="relative z-[2] mx-auto max-w-[1380px] px-4 sm:px-8">
        <div className="grid items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Reveal variant="fade">
              <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.24em] text-brass-light">Follow Monte Cielo</p>
            </Reveal>
            <RevealHeading
              id="community-heading"
              text="Stay close, wherever you are"
              className="mt-3 font-display text-[2.6rem] font-medium leading-[1.02] sm:text-7xl"
            />
          </div>
          <Reveal variant="blur" delay={250} className="lg:col-span-5">
            <p className="text-base leading-relaxed text-ivory/70">
              Stay up to date on promos, events, and memorial services at Monte Cielo Eternal Garden — and reach our sales team in a tap.
            </p>
          </Reveal>
        </div>

        <div className="mt-14 grid gap-6 lg:grid-cols-12">
          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-6 lg:grid-cols-1 xl:grid-cols-2">
            <PlatformCard social={byId.facebook} index={0} />
            <PlatformCard social={instagram} index={1} />
            <Reveal variant="up" delay={280} className="sm:col-span-2 lg:col-span-1 xl:col-span-2">
              <a href={messenger.url} target="_blank" rel="noreferrer" className="messenger-bar group">
                <span className="messenger-bar-icon"><SocialIcon id="messenger" size={26} /></span>
                <span className="min-w-0 flex-1 basis-[12rem]">
                  <span className="block font-display text-xl font-medium text-ivory">{messenger.handle}</span>
                  <span className="mt-0.5 block text-sm text-ivory/65">{messenger.blurb}</span>
                </span>
                <span className="messenger-bar-cta">
                  {messenger.cta}
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="btn-arrow"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
                </span>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </Reveal>
          </div>

          <Reveal variant="scale" delay={200} className="lg:col-span-6">
            {!FEED.instagram.length && INSTAGRAM_POSTS.length > 0 ? (
              <InstagramRail codes={INSTAGRAM_POSTS} profile={instagram} />
            ) : (
            <div ref={mosaicRef} className="social-mosaic group/mosaic">
              {[0, 1, 2].map((col) => (
                <span key={col} className={`social-mosaic-col social-mosaic-col--${col}`}>
                  {mosaic.filter((_, i) => i % 3 === col).map((tile) => (
                    <a
                      key={tile.src}
                      href={tile.url ?? instagram.url}
                      target="_blank"
                      rel="noreferrer"
                      tabIndex={tile.url ? undefined : -1}
                      aria-label={tile.url ? `Instagram post from ${timeAgo(tile.date)}${tile.caption ? `: ${tile.caption.slice(0, 80)}` : ''} (opens in a new tab)` : undefined}
                      aria-hidden={tile.url ? undefined : 'true'}
                      className="social-tile"
                    >
                      <img src={tile.src} alt="" loading="lazy" />
                      {tile.type && <PostBadge type={tile.type} />}
                      <span className="social-tile-veil" aria-hidden="true">
                        <SocialIcon id="instagram" size={26} />
                        {tile.caption && <span className="social-tile-caption">{tile.caption}</span>}
                      </span>
                    </a>
                  ))}
                  {col === 1 && (
                    <a href={instagram.url} target="_blank" rel="noreferrer" className="social-tile social-tile--cta">
                      <SocialIcon id="instagram" size={34} />
                      <span className="mt-3 text-center text-sm font-semibold leading-snug">Follow us</span>
                      <span className="sr-only"> on Instagram, {instagram.handle} (opens in a new tab)</span>
                    </a>
                  )}
                </span>
              ))}
              <span aria-hidden="true" className="social-mosaic-fade" />
            </div>
            )}
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Floating chat dock ---------------- */

export function SocialDock() {
  const [visible, setVisible] = useState(false);
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setVisible(window.scrollY > window.innerHeight * 0.7);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
    };
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    const onDown = (e) => { if (!rootRef.current?.contains(e.target)) setOpen(false); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  const items = [
    { id: 'messenger', label: 'Messenger', href: byId.messenger.url, external: true },
    { id: 'facebook', label: 'Facebook', href: byId.facebook.url, external: true },
    { id: 'instagram', label: 'Instagram', href: byId.instagram.url, external: true },
    { id: 'phone', label: `Call ${CONTACT.phones[0].display}`, href: `tel:${CONTACT.phones[0].tel}` },
  ];

  return (
    <div ref={rootRef} className={`social-dock ${visible || open ? 'is-visible' : ''} ${open ? 'is-open' : ''}`}>
      <ul id="social-dock-menu" className="social-dock-menu" aria-hidden={!open}>
        {items.map((item, i) => (
          <li key={item.id} style={{ '--i': items.length - 1 - i }}>
            <a
              href={item.href}
              tabIndex={open ? 0 : -1}
              {...(item.external ? { target: '_blank', rel: 'noreferrer' } : {})}
              className={`social-dock-item social-chip--${item.id}`}
              onClick={() => setOpen(false)}
            >
              <span className="social-dock-label">{item.label}</span>
              <span className={`social-dock-icon social-dock-icon--${item.id}`}>
                <SocialIcon id={item.id} size={20} />
              </span>
            </a>
          </li>
        ))}
      </ul>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="social-dock-menu"
        aria-label={open ? 'Close contact options' : 'Chat or follow us'}
        onClick={() => setOpen((v) => !v)}
        className="social-dock-toggle"
      >
        <span aria-hidden="true" className="social-dock-ping" />
        <span className="social-dock-toggle-icon is-chat"><SocialIcon id="messenger" size={26} /></span>
        <span className="social-dock-toggle-icon is-close" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </span>
      </button>
    </div>
  );
}
