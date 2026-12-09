import { useEffect, useRef, useState } from 'react';

const HOLD_MS = 2100;
const EXIT_MS = 1100;
const WORD = 'Monte Cielo';

/**
 * Opening title card, shown once per browser session. Click or press any key to skip.
 * onReveal fires as the curtain starts lifting, so the hero can animate in underneath it.
 */
export default function Preloader({ onReveal, onDone }) {
  const [stage, setStage] = useState('enter');
  const [percent, setPercent] = useState(0);
  const callbacks = useRef({ onReveal, onDone });
  callbacks.current = { onReveal, onDone };

  const exit = useRef(() => {});
  exit.current = () => {
    if (stage !== 'enter') return;
    setStage('exit');
    callbacks.current.onReveal?.();
  };

  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';

    let frame = 0;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / (HOLD_MS - 250));
      setPercent(Math.round((1 - (1 - t) ** 3) * 100));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const timer = setTimeout(() => exit.current(), HOLD_MS);
    const skip = () => exit.current();
    window.addEventListener('keydown', skip);

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      window.removeEventListener('keydown', skip);
      root.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    if (stage !== 'exit') return undefined;
    document.documentElement.style.overflow = '';
    const timer = setTimeout(() => callbacks.current.onDone?.(), EXIT_MS);
    return () => clearTimeout(timer);
  }, [stage]);

  return (
    <div
      className={`preloader ${stage === 'exit' ? 'is-exit' : ''}`}
      onClick={() => exit.current()}
      role="presentation"
    >
      <div className="preloader-grain" aria-hidden="true" />
      <div className="preloader-content">
        <img src="/brand/monte-cielo-logo.png" alt="" width="240" height="112" className="preloader-logo" />
        <p className="preloader-word font-display" aria-label={WORD}>
          {[...WORD].map((ch, i) => (
            <span key={i} className="preloader-letter" style={{ animationDelay: `${300 + i * 55}ms` }} aria-hidden="true">
              {ch === ' ' ? ' ' : ch}
            </span>
          ))}
        </p>
        <span className="preloader-line" aria-hidden="true" />
        <p className="preloader-sub">Eternal Gardens</p>
      </div>
      <div className="preloader-foot" aria-hidden="true">
        <span>General Santos City</span>
        <span className="tabular-nums">{String(percent).padStart(3, '0')}</span>
      </div>
    </div>
  );
}
