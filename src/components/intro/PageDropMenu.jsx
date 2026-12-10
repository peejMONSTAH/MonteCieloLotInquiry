import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const DROP_MS = 800;
const GROW_MS = 820;
const WIPE_MS = 850;

/** Resolve once the browser has painted and has a quiet moment (or after `max` ms at most). */
const settle = (min = 0, max = 600) => new Promise((resolve) => {
  const start = performance.now();
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 50));
    idle(() => setTimeout(resolve, Math.max(0, min - (performance.now() - start))), { timeout: max });
  }));
});

/* A pick that switches pages hands its card over to the next page, which wipes it away on arrival. */
let arrival = null;
const ARRIVED = 'page-drop:arrived';

/**
 * False while a page-switching pick is still wiping its cover away. Heavy work (a WebGL scene) waits
 * for it, so the wipe gets every frame.
 */
export function useAfterArrival() {
  const [done, setDone] = useState(() => !arrival);
  useEffect(() => {
    if (done) return undefined;
    const go = () => setDone(true);
    window.addEventListener(ARRIVED, go);
    const fallback = setTimeout(go, 4000);
    return () => { window.removeEventListener(ARRIVED, go); clearTimeout(fallback); };
  }, [done]);
  return done;
}

/** The picked card, filling the screen: tint, logo and title. */
function Cover({ card, className = '', style }) {
  return (
    <div aria-hidden="true" className={`page-drop-cover ${className}`} style={{ '--tint': card.tint, ...style }}>
      <span className="page-drop-cover-bg" />
      <img src={card.image} alt="" className="page-drop-cover-photo" />
      <span className="page-drop-cover-text">
        <img src="/site/logo-mark.png" alt="" width="96" height="40" className="page-drop-mark" />
        <span className="page-drop-cover-title">{card.title}</span>
      </span>
    </div>
  );
}

/** Rendered by the page that was switched to: the card that brought you here wipes up off the screen. */
export function PageDropArrival() {
  // Read without clearing here: React may run this twice in development.
  const [card] = useState(() => arrival);
  const [state, setState] = useState(card ? 'full' : 'done');
  useEffect(() => {
    if (!card) return undefined;
    arrival = null;
    let alive = true;
    let end = 0;
    // Wait for the new page to mount, lay out and scroll to its section under the cover, so the wipe
    // never competes with that work for frames.
    settle(320, 900).then(() => {
      if (!alive) return;
      setState('leaving');
      end = setTimeout(() => {
        setState('done');
        window.dispatchEvent(new Event(ARRIVED));
      }, WIPE_MS + 60);
    });
    return () => { alive = false; clearTimeout(end); };
  }, [card]);
  if (state === 'done') return null;
  return <Cover card={card} className={`is-full is-arrival ${state === 'leaving' ? 'is-leaving' : ''}`} />;
}

/**
 * Page drop navigation: the page you are on shrinks into a card that drops to the bottom of the screen,
 * and the destinations rise above it as tall poster cards. The dropped page is a button back to where
 * you were. Picking a card grows it to fill the screen; the page jumps to the destination behind it,
 * then the card wipes upward to reveal it, so the journey reads as one motion.
 *
 * `stageRef` is the element holding the whole page (header to footer). It is transformed in place,
 * clipped to the part that was on screen, so the dropped card is the live page, not a picture of it.
 *
 * Each card has `onSelect(instant)`; `leavesPage` marks one that switches pages.
 */
export default function PageDropMenu({ open, onClose, cards, stageRef, pageLabel, reduced }) {
  const dialogRef = useRef(null);
  const timers = useRef([]);
  const [phase, setPhase] = useState('closed'); // closed → opening → open → (closing | picking) → closed
  const [cardRect, setCardRect] = useState(null);
  const [pick, setPick] = useState(null); // { card, rect, stage: 'grow' | 'full' | 'leaving' }

  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));

  // Open: freeze scrolling, clip the stage to the visible viewport, then drop it on the next frame.
  useLayoutEffect(() => {
    if (!open || phase !== 'closed') return;
    const stage = stageRef.current;
    const dialog = dialogRef.current;
    if (!stage || !dialog) return;
    const root = document.documentElement;
    const y = window.scrollY;
    const vw = root.clientWidth;
    const vh = window.innerHeight;
    const gutter = window.innerWidth - vw;
    const narrow = vw < 640;
    const scale = narrow ? 0.46 : Math.min(0.34, 420 / vw);
    const w = vw * scale;
    const h = vh * scale;
    // The card peeks up from the bottom edge, like a page set down on a desk.
    const top = vh - h * (narrow ? 0.72 : 0.7);
    setCardRect({ left: (vw - w) / 2, top, width: w, height: Math.min(h, vh - top) });
    setPick(null);

    root.classList.add('page-drop-lock');
    if (gutter > 0) root.style.setProperty('--page-drop-gutter', `${gutter}px`);
    const below = Math.max(0, stage.offsetHeight - y - vh);
    stage.style.setProperty('--drop-clip-top', `${y}px`);
    stage.style.setProperty('--drop-clip-bottom', `${below}px`);
    stage.style.setProperty('--drop-origin', `50% ${y}px`);
    stage.style.setProperty('--drop-scale', String(scale));
    stage.style.setProperty('--drop-y', `${top}px`);
    stage.classList.add('page-drop-stage');
    stage.setAttribute('inert', '');
    dialog.showModal();
    setPhase('opening');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!reduced) stage.classList.add('is-dropped');
      setPhase('open');
    }));
  }, [open, phase, reduced, stageRef]);

  // Close request from outside (the menu button toggled).
  useEffect(() => {
    if (!open && (phase === 'open' || phase === 'opening')) close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    cleanUp();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Put the page back to normal. `snap` skips the lift animation (it happens under a cover). */
  function cleanUp(snap = false) {
    const stage = stageRef.current;
    const root = document.documentElement;
    if (stage && snap) stage.style.transition = 'none';
    root.classList.remove('page-drop-lock');
    root.style.removeProperty('--page-drop-gutter');
    if (!stage) return;
    stage.classList.remove('page-drop-stage', 'is-dropped');
    stage.removeAttribute('inert');
    ['--drop-clip-top', '--drop-clip-bottom', '--drop-origin', '--drop-scale', '--drop-y']
      .forEach((name) => stage.style.removeProperty(name));
    if (snap) {
      void stage.offsetHeight;
      stage.style.removeProperty('transition');
    }
  }

  function finish() {
    if (dialogRef.current?.open) dialogRef.current.close();
    setPhase('closed');
    setPick(null);
    onClose();
  }

  /** Lift the page back up where it was. */
  function close() {
    if (phase !== 'open' && phase !== 'opening') return;
    setPhase('closing');
    stageRef.current?.classList.remove('is-dropped');
    later(() => { cleanUp(); finish(); }, reduced ? 180 : DROP_MS);
  }

  /** Grow the picked card over the screen, go to its destination underneath, then wipe the card away. */
  function choose(card, button) {
    if (phase !== 'open') return;
    if (reduced) {
      setPhase('closing');
      cleanUp(true);
      card.onSelect(true);
      if (!card.leavesPage) finish();
      return;
    }
    const r = button.getBoundingClientRect();
    setPhase('picking');
    setPick({ card, rect: { x: r.left, y: r.top, sx: r.width / window.innerWidth, sy: r.height / window.innerHeight }, stage: 'grow' });
    requestAnimationFrame(() => requestAnimationFrame(() => setPick((p) => p && { ...p, stage: 'full' })));
    later(() => {
      cleanUp(true);
      if (card.leavesPage) {
        // The next page takes over the cover; this one is about to unmount.
        arrival = card;
        card.onSelect(true);
        return;
      }
      card.onSelect(true);
      // Let the jump paint and the sections it lands on start their reveals, then wipe.
      settle(140, 400).then(() => {
        setPick((p) => p && { ...p, stage: 'leaving' });
        later(finish, WIPE_MS + 60);
      });
    }, GROW_MS);
  }

  const shown = phase === 'open';

  return (
    <dialog
      ref={dialogRef}
      aria-label="Site menu"
      className={`page-drop ${shown ? 'is-open' : ''} ${pick ? 'is-picking' : ''}`}
      onCancel={(event) => { event.preventDefault(); close(); }}
    >
      <div className="page-drop-bar">
        <span className="flex items-center gap-2.5">
          <img src="/brand/monte-cielo-logo.png" alt="" width="240" height="112" className="h-8 w-auto" />
          <span className="font-display text-lg text-ivory">Monte Cielo</span>
        </span>
        <button type="button" onClick={close} className="page-drop-close">
          Close
          <span aria-hidden="true" className="page-drop-x" />
        </button>
      </div>

      <nav aria-label="Pages" className="page-drop-track">
        <ul className="page-drop-cards">
          {cards.map((card, index) => (
            <li key={card.id} style={{ '--i': index }} className={pick?.card.id === card.id ? 'is-picked' : ''}>
              <button
                type="button"
                onClick={(event) => choose(card, event.currentTarget)}
                aria-current={card.current ? 'location' : undefined}
                className="page-drop-card"
                style={{ '--tint': card.tint }}
              >
                <span className="page-drop-card-face">
                  <img src="/site/logo-mark.png" alt="" width="96" height="40" className="page-drop-mark" />
                  {card.current && <span className="page-drop-now"><span className="page-drop-dot" aria-hidden="true" /> Viewing</span>}
                  <span className="page-drop-title">{card.title}</span>
                  <span className="page-drop-line">{card.line}</span>
                </span>
                <span className="page-drop-photo">
                  <img src={card.image} alt="" loading="lazy" decoding="async" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {cardRect && (
        <button
          type="button"
          onClick={close}
          className="page-drop-here"
          style={reduced ? undefined : { left: cardRect.left, top: cardRect.top, width: cardRect.width, height: cardRect.height }}
        >
          <span className="page-drop-here-label">
            <span className="page-drop-dot" aria-hidden="true" /> You are here · {pageLabel}
          </span>
        </button>
      )}

      {pick && (
        <Cover
          card={pick.card}
          className={pick.stage === 'grow' ? '' : pick.stage === 'full' ? 'is-full' : 'is-full is-leaving'}
          style={{ '--from-x': `${pick.rect.x}px`, '--from-y': `${pick.rect.y}px`, '--from-sx': pick.rect.sx, '--from-sy': pick.rect.sy }}
        />
      )}
    </dialog>
  );
}
