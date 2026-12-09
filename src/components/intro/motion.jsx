import { useEffect, useRef, useState } from 'react';

/* Motion toolkit for the marketing site. Dependency-free: IntersectionObserver for reveals,
   one rAF-throttled scroll listener per scrubbed element (writes CSS vars, never re-renders),
   and a canvas for ambient particles. Everything degrades to static under reduced motion. */

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';
const FINE_POINTER_QUERY = '(hover: hover) and (pointer: fine)';

function matches(query) {
  return typeof window !== 'undefined' && window.matchMedia?.(query).matches;
}

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => Boolean(matches(REDUCED_QUERY)));
  useEffect(() => {
    const mq = window.matchMedia(REDUCED_QUERY);
    const update = () => setReduced(mq.matches);
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return reduced;
}

export function useInView(ref, { once = true, rootMargin = '0px 0px -12% 0px', threshold = 0 } = {}) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (!('IntersectionObserver' in window)) {
      setInView(true);
      return undefined;
    }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setInView(true);
        if (once) io.disconnect();
      } else if (!once) {
        setInView(false);
      }
    }, { rootMargin, threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, once, rootMargin, threshold]);
  return inView;
}

/** Fades/slides its content in once it scrolls into view. `when` overrides the observer. */
export function Reveal({ as: Tag = 'div', variant = 'up', delay = 0, when, className = '', style, children, ...rest }) {
  const ref = useRef(null);
  const seen = useInView(ref);
  const shown = when ?? seen;
  return (
    <Tag
      ref={ref}
      data-reveal={variant}
      className={`${className} ${shown ? 'is-in' : ''}`}
      style={{ '--reveal-delay': `${delay}ms`, ...style }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/** Masked word-by-word rise. `words` items may be strings or nodes. */
export function SplitWords({ words, baseDelay = 0, step = 65 }) {
  return words.map((word, i) => (
    <span key={i}>
      <span className="word-mask">
        <span className="word-inner" style={{ transitionDelay: `${baseDelay + i * step}ms` }}>{word}</span>
      </span>
      {i < words.length - 1 ? ' ' : null}
    </span>
  ));
}

/** A heading whose words rise in when scrolled into view. */
export function RevealHeading({ as: Tag = 'h2', text, className = '', baseDelay = 0, step = 55, when, ...rest }) {
  const ref = useRef(null);
  const seen = useInView(ref);
  const shown = when ?? seen;
  return (
    <Tag ref={ref} className={`${className} ${shown ? 'is-in' : ''}`} {...rest}>
      <SplitWords words={text.split(' ')} baseDelay={baseDelay} step={step} />
    </Tag>
  );
}

const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t));

/** Counts from 0 to `value` once visible. Screen readers get the final value only. */
export function CountUp({ value, format = (n) => Math.round(n).toLocaleString(), duration = 2000, delay = 0 }) {
  const ref = useRef(null);
  const seen = useInView(ref);
  const reduced = usePrefersReducedMotion();
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (!seen) return undefined;
    if (reduced) {
      setShown(value);
      return undefined;
    }
    let frame = 0;
    let start = 0;
    const timer = setTimeout(() => {
      const tick = (now) => {
        if (!start) start = now;
        const t = Math.min(1, (now - start) / duration);
        setShown(value * easeOutExpo(t));
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, delay);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [seen, value, duration, delay, reduced]);

  return (
    <span ref={ref}>
      <span className="sr-only">{format(value)}</span>
      <span aria-hidden="true">{format(shown)}</span>
    </span>
  );
}

/**
 * Writes scroll progress (0–1) into `--p` on the element.
 *  through: element enters at the bottom → leaves at the top
 *  pin:     sticky track, top hits top → bottom hits bottom
 *  exit:    top at viewport top → bottom at viewport top
 */
export function useScrollProgress(ref, { mode = 'through', onProgress, disabled = false } = {}) {
  const callback = useRef(onProgress);
  callback.current = onProgress;

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (disabled) {
      el.style.setProperty('--p', '1');
      callback.current?.(1, el);
      return undefined;
    }
    let frame = 0;
    const measure = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      let p;
      if (mode === 'pin') p = -rect.top / Math.max(1, rect.height - vh);
      else if (mode === 'exit') p = -rect.top / Math.max(1, rect.height);
      else p = (vh - rect.top) / (vh + rect.height);
      p = Math.min(1, Math.max(0, p));
      el.style.setProperty('--p', p.toFixed(4));
      callback.current?.(p, el);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [ref, mode, disabled]);
}

function useFinePointerEffect(ref, setup, deps) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !matches(FINE_POINTER_QUERY) || matches(REDUCED_QUERY)) return undefined;
    return setup(el);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** Buttons that lean toward the cursor. */
export function useMagnetic(strength = 0.28) {
  const ref = useRef(null);
  useFinePointerEffect(ref, (el) => {
    const move = (event) => {
      const rect = el.getBoundingClientRect();
      const x = event.clientX - (rect.left + rect.width / 2);
      const y = event.clientY - (rect.top + rect.height / 2);
      el.style.transform = `translate3d(${x * strength}px, ${y * strength}px, 0)`;
    };
    const leave = () => { el.style.transform = ''; };
    el.classList.add('is-magnetic');
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  }, [strength]);
  return ref;
}

export function MagneticButton({ strength, ...props }) {
  const ref = useMagnetic(strength);
  return <button ref={ref} type="button" {...props} />;
}

/** Gentle 3D tilt plus a moving glare (`--gx`, `--gy`). */
export function useTilt(max = 5) {
  const ref = useRef(null);
  useFinePointerEffect(ref, (el) => {
    const move = (event) => {
      const rect = el.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width;
      const py = (event.clientY - rect.top) / rect.height;
      el.style.transform = `perspective(1400px) rotateX(${(0.5 - py) * max}deg) rotateY(${(px - 0.5) * max}deg)`;
      el.style.setProperty('--gx', `${px * 100}%`);
      el.style.setProperty('--gy', `${py * 100}%`);
    };
    const leave = () => { el.style.transform = ''; };
    el.classList.add('is-tilt');
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  }, [max]);
  return ref;
}

/** Cursor-following light on dark sections (`--mx`, `--my`). */
export function useSpotlight() {
  const ref = useRef(null);
  useFinePointerEffect(ref, (el) => {
    let frame = 0;
    let last = null;
    const apply = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${last.clientX - rect.left}px`);
      el.style.setProperty('--my', `${last.clientY - rect.top}px`);
      el.style.setProperty('--spot', '1');
    };
    const move = (event) => {
      last = event;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const leave = () => el.style.setProperty('--spot', '0');
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  }, []);
  return ref;
}

function makeSprite(rgb) {
  const size = 64;
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const ctx = sprite.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, `rgba(${rgb},1)`);
  g.addColorStop(0.25, `rgba(${rgb},0.55)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return sprite;
}

/** Drifting motes of light — dust in a sunbeam, or fireflies at dusk. */
export function Particles({ count = 60, rgb = '237,211,161', className = '' }) {
  const ref = useRef(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || reduced) return undefined;
    const ctx = canvas.getContext('2d');
    const sprite = makeSprite(rgb);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    let motes = [];
    let frame = 0;
    let running = false;

    const spawn = (anywhere) => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : h + 12,
      r: Math.random() * 2.2 + 0.6,
      vy: -(Math.random() * 0.28 + 0.05),
      vx: (Math.random() - 0.5) * 0.1,
      a: Math.random() * 0.55 + 0.2,
      t: Math.random() * Math.PI * 2,
      ts: Math.random() * 0.018 + 0.004,
    });

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      motes = Array.from({ length: count }, () => spawn(true));
    };

    const tick = () => {
      frame = requestAnimationFrame(tick);
      ctx.clearRect(0, 0, w, h);
      for (const m of motes) {
        m.t += m.ts;
        m.x += m.vx + Math.sin(m.t) * 0.12;
        m.y += m.vy;
        if (m.y < -12) Object.assign(m, spawn(false));
        ctx.globalAlpha = m.a * (0.5 + 0.5 * Math.sin(m.t * 2.3));
        const s = m.r * 6;
        ctx.drawImage(sprite, m.x - s / 2, m.y - s / 2, s, s);
      }
      ctx.globalAlpha = 1;
    };

    const start = () => {
      if (running) return;
      running = true;
      frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(frame);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()));
    io.observe(canvas);

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
    };
  }, [count, rgb, reduced]);

  if (reduced) return null;
  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
}

/** Thin brass bar showing how far down the page the reader is. */
export function ScrollProgressBar({ className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? window.scrollY / max : 0;
      if (ref.current) ref.current.style.transform = `scaleX(${p})`;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);
  return <div ref={ref} aria-hidden="true" className={`scroll-progress ${className}`} />;
}

/** Header that condenses after leaving the top and tucks away while scrolling down. */
export function useHeaderState() {
  const [state, setState] = useState({ scrolled: false, hidden: false });
  useEffect(() => {
    let anchor = window.scrollY;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const delta = y - anchor;
      setState((prev) => {
        let hidden = prev.hidden;
        if (y < 160) hidden = false;
        else if (delta > 8) hidden = true;
        else if (delta < -8) hidden = false;
        const scrolled = y > 24;
        return prev.hidden === hidden && prev.scrolled === scrolled ? prev : { hidden, scrolled };
      });
      if (Math.abs(delta) > 8 || y < 160) anchor = y;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
    };
  }, []);
  return state;
}

/** Which of the given section ids sits in the middle of the viewport. */
export function useActiveSection(ids) {
  const [active, setActive] = useState(null);
  const key = ids.join('|');
  useEffect(() => {
    const els = key.split('|').map((id) => document.getElementById(id)).filter(Boolean);
    if (!els.length || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) setActive(entry.target.id);
      }
    }, { rootMargin: '-45% 0px -50% 0px' });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [key]);
  return active;
}
