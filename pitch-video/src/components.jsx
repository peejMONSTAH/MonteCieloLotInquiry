import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { color, sans, serif } from './theme';

const ease = Easing.bezier(0.45, 0, 0.2, 1);

// Interpolates a list of keyframes [{f, ...values}] at the current frame.
export function keyed(frame, keys, prop) {
  if (keys.length === 1) return keys[0][prop];
  return interpolate(frame, keys.map((k) => k.f), keys.map((k) => k[prop]), {
    easing: ease, extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
}

export const rise = (frame, fps, delay = 0, distance = 40) => {
  const p = spring({ frame: frame - delay, fps, config: { damping: 200, mass: 0.8 } });
  return { opacity: p, transform: `translateY(${(1 - p) * distance}px)` };
};

export const fadeBetween = (frame, start, end, duration = 15) =>
  interpolate(frame, [start, start + duration, end - duration, end], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });

// A screenshot with a smooth camera: x/y are the focus point (0–1), s the zoom.
export function Shot({ src, keys, width, height, style }) {
  const frame = useCurrentFrame();
  const s = keyed(frame, keys, 's');
  const x = keyed(frame, keys, 'x');
  const y = keyed(frame, keys, 'y');
  const tx = Math.min(0, Math.max(width - width * s, width / 2 - x * width * s));
  const ty = Math.min(0, Math.max(height - height * s, height / 2 - y * height * s));
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', ...style }}>
      <Img src={staticFile(`shots/${src}.png`)}
        style={{ width, height, transformOrigin: '0 0', transform: `translate(${tx}px, ${ty}px) scale(${s})` }} />
    </div>
  );
}

export function BrowserFrame({ width, children, style }) {
  const height = (width * 9) / 16;
  return (
    <div style={{
      width, borderRadius: 22, overflow: 'hidden', background: '#fff',
      boxShadow: '0 2px 6px rgba(20,48,42,.08), 0 40px 90px -30px rgba(20,48,42,.45)',
      border: '1px solid rgba(20,48,42,.08)', ...style,
    }}>
      <div style={{ height: 44, display: 'flex', alignItems: 'center', gap: 8, padding: '0 18px', background: '#f3f1ec', borderBottom: `1px solid ${color.line}` }}>
        {['#e0a39a', '#e3c681', '#9cc7b2'].map((c) => <span key={c} style={{ width: 12, height: 12, borderRadius: 6, background: c }} />)}
        <div style={{ margin: '0 auto', transform: 'translateX(-30px)', padding: '6px 18px', borderRadius: 999, background: '#fff', fontFamily: sans, fontSize: 15, color: color.muted, border: `1px solid ${color.line}` }}>
          memorial-park / lot-map
        </div>
      </div>
      <div style={{ position: 'relative', width, height }}>{typeof children === 'function' ? children(width, height) : children}</div>
    </div>
  );
}

export function Phone({ src, width = 300, style }) {
  const height = (width * 2532) / 1170;
  return (
    <div style={{ width: width + 24, padding: 12, borderRadius: 54, background: color.deep, boxShadow: '0 40px 80px -30px rgba(14,34,29,.6)', ...style }}>
      <div style={{ position: 'relative', width, height, borderRadius: 42, overflow: 'hidden', background: '#fff' }}>
        <Img src={staticFile(`shots/${src}.png`)} style={{ width, height }} />
        <div style={{ position: 'absolute', top: 10, left: '50%', width: 96, height: 26, marginLeft: -48, borderRadius: 20, background: color.deep }} />
      </div>
    </div>
  );
}

export function Background({ dark = 0 }) {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 140) * 40;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(1200px 800px at ${20 + drift / 10}% 10%, #ffffff 0%, ${color.paper} 55%, #ece6d9 100%)` }} />
      <AbsoluteFill style={{ background: `radial-gradient(900px 700px at ${85 - drift / 12}% 95%, rgba(31,74,63,.10), transparent 70%)` }} />
      <AbsoluteFill style={{ background: `radial-gradient(1100px 800px at 50% 40%, ${color.forest} 0%, ${color.canopy} 55%, ${color.deep} 100%)`, opacity: dark }} />
    </AbsoluteFill>
  );
}

export function Monogram({ size = 96 }) {
  return (
    <div style={{ width: size, height: size, borderRadius: size * 0.28, display: 'grid', placeItems: 'center', background: 'rgba(255,255,255,.06)', boxShadow: `inset 0 0 0 1.5px rgba(201,169,110,.55)` }}>
      <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 32 32" fill="none" strokeLinecap="round">
        <path d="M9 25V14a7 7 0 0 1 14 0v11M6 25.5h20" stroke={color.brassLight} strokeWidth="2" />
        <path d="M16 11.5v7M13 14.5h6" stroke={color.ivory} strokeWidth="1.8" />
      </svg>
    </div>
  );
}

export function Chip({ children, style }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, padding: '12px 20px', borderRadius: 999, background: '#fff', border: `1px solid ${color.line}`, boxShadow: '0 4px 16px -6px rgba(20,48,42,.15)', fontFamily: sans, fontSize: 22, fontWeight: 500, color: color.ink, ...style }}>
      <span style={{ width: 8, height: 8, borderRadius: 4, background: color.brass }} />{children}
    </span>
  );
}

// Text column on the left, a browser frame on the right.
export function FeatureLayout({ eyebrow, title, body, chips = [], aside, children, frameWidth = 1180 }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 200 } });
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: 110, top: 0, bottom: 120, width: 560, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ ...rise(frame, fps, 4), fontFamily: sans, fontSize: 18, fontWeight: 600, letterSpacing: '0.2em', textTransform: 'uppercase', color: color.brass }}>{eyebrow}</div>
        <div style={{ ...rise(frame, fps, 9), marginTop: 18, fontFamily: serif, fontWeight: 600, fontSize: 80, lineHeight: 1.02, letterSpacing: '-0.01em', color: color.canopy }}>{title}</div>
        {body && <div style={{ ...rise(frame, fps, 14), marginTop: 24, fontFamily: sans, fontSize: 26, lineHeight: 1.5, color: color.muted }}>{body}</div>}
        {aside && <div style={{ ...rise(frame, fps, 18), marginTop: 36 }}>{aside}</div>}
        <div style={{ marginTop: 34, display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          {chips.map((chip, i) => <Chip key={chip} style={rise(frame, fps, 22 + i * 6, 20)}>{chip}</Chip>)}
        </div>
      </div>
      <div style={{
        position: 'absolute', right: 70, top: 150,
        opacity: enter, transform: `perspective(2200px) translateX(${(1 - enter) * 80}px) rotateY(${(1 - enter) * -8}deg)`,
      }}>
        <BrowserFrame width={frameWidth}>{children}</BrowserFrame>
      </div>
    </AbsoluteFill>
  );
}
