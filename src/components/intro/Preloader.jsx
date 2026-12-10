import { useEffect, useRef, useState } from 'react';
import { Particles } from './motion';
import { BRAND } from './siteContent';

/* First-visit intro: the logo rises, "Monte Cielo" flips up letter by letter, the
   letters fill with the chapel photo, then the camera zooms through them into the
   site, whose opening slide is the same photo. */
const FILL_AT = 2900;
const ZOOM_AT = 3600;
const ZOOM_MS = 1250;
const WORD = BRAND.short;
const SUB = BRAND.sub;
const PHOTO = '/site/chapel-front.jpg';

export default function Preloader({ onReveal, onDone }) {
  const [stage, setStage] = useState('enter'); // enter → fill → zoom
  const callbacks = useRef({ onReveal, onDone });
  callbacks.current = { onReveal, onDone };
  const zoomed = useRef(false);

  const zoom = useRef(() => {});
  zoom.current = () => {
    if (zoomed.current) return;
    zoomed.current = true;
    setStage('zoom');
    document.documentElement.style.overflow = '';
    callbacks.current.onReveal?.();
    setTimeout(() => callbacks.current.onDone?.(), ZOOM_MS);
  };

  useEffect(() => {
    const root = document.documentElement;
    root.style.overflow = 'hidden';
    // Warm the photo so the fill never shows an empty frame.
    new Image().src = PHOTO;
    const fill = setTimeout(() => setStage((s) => (s === 'enter' ? 'fill' : s)), FILL_AT);
    const go = setTimeout(() => zoom.current(), ZOOM_AT);
    const skip = () => zoom.current();
    window.addEventListener('keydown', skip);
    return () => {
      clearTimeout(fill);
      clearTimeout(go);
      window.removeEventListener('keydown', skip);
      root.style.overflow = '';
    };
  }, []);

  return (
    <div
      className={`first-intro ${stage !== 'enter' ? 'is-fill' : ''} ${stage === 'zoom' ? 'is-zoom' : ''}`}
      onClick={() => zoom.current()}
      aria-hidden="true"
    >
      <div className="fi-bg">
        <Particles count={55} />
        <div className="fi-grain" />
      </div>

      <div className="fi-stage">
        <div className="fi-fade">
          <div className="fi-logo">
            <img src="/site/logo-mark.png" alt="" width="962" height="409" />
            <span className="fi-logo-shine" />
          </div>
        </div>

        {/* Two stacked copies: the flip animates plain letters, and the photo-filled copy
            crossfades in afterwards. Clipping a photo to text that is mid-3D-transform
            renders as solid blocks in Chrome. */}
        <div className="fi-wordwrap font-display">
          <p className="fi-word fi-word--letters">
            {[...WORD].map((ch, i) => (
              <span key={i} className="fi-letter" style={{ '--i': i }}>
                {ch === ' ' ? '\u00a0' : ch}
              </span>
            ))}
          </p>
          <p className="fi-word fi-word--photo" style={{ backgroundImage: `url(${PHOTO})` }}>
            {[...WORD].map((ch, i) => (
              <span key={i} className="fi-glyph">{ch === ' ' ? '\u00a0' : ch}</span>
            ))}
          </p>
        </div>

        <div className="fi-fade">
          <span className="fi-line" />
          <p className="fi-sub">
            {[...SUB].map((ch, i) => (
              <span key={i} style={{ '--i': i }}>{ch === ' ' ? '\u00a0' : ch}</span>
            ))}
          </p>
          <p className="fi-tagline font-display">{BRAND.tagline}</p>
        </div>
      </div>

      <p className="fi-skip">Click to enter</p>
    </div>
  );
}
