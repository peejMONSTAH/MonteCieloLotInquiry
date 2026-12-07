import { AbsoluteFill, Easing, Img, interpolate, random, staticFile, useCurrentFrame } from 'remotion';
import { CLIP_FRAMES, color, sans, serif } from './theme';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
export const ramp = (f, from, to, a = 0, b = 1, easing = Easing.inOut(Easing.cubic)) => interpolate(f, [from, to], [a, b], { ...clamp, easing });

export function clipFrame(clip, f) {
  const i = Math.max(0, Math.min(CLIP_FRAMES[clip] - 1, Math.round(f)));
  return staticFile(`clips/${clip}/${String(i).padStart(4, '0')}.jpg`);
}

// Colour grades: a CSS filter on the footage, a tinted light layer and a vignette.
const GRADES = {
  dusk: {
    filter: 'saturate(0.9) contrast(1.12) brightness(0.74) sepia(0.32)',
    layers: [
      { background: 'linear-gradient(180deg, rgba(255,150,70,0.85) 0%, rgba(230,120,90,0.45) 40%, rgba(40,40,90,0.5) 100%)', mixBlendMode: 'soft-light' },
      { background: 'linear-gradient(180deg, rgba(255,190,120,0.18) 0%, rgba(20,20,45,0.5) 100%)', mixBlendMode: 'multiply' },
    ],
    vignette: 0.6,
  },
  cold: {
    filter: 'grayscale(0.7) contrast(1.15) brightness(0.74)',
    layers: [{ background: 'rgba(40,64,96,0.45)', mixBlendMode: 'multiply' }, { background: 'rgba(120,150,190,0.2)', mixBlendMode: 'soft-light' }],
    vignette: 0.75,
  },
  bright: {
    filter: 'saturate(1.08) contrast(1.06) brightness(1.02)',
    layers: [{ background: 'linear-gradient(180deg, rgba(255,214,160,0.3), rgba(255,255,255,0) 60%)', mixBlendMode: 'soft-light' }],
    vignette: 0.35,
  },
  deep: {
    filter: 'saturate(0.95) contrast(1.08) brightness(0.62)',
    layers: [{ background: 'linear-gradient(90deg, rgba(8,24,20,0.85) 0%, rgba(8,24,20,0.35) 55%, rgba(8,24,20,0.1) 100%)' }],
    vignette: 0.5,
  },
  survey: {
    filter: 'grayscale(0.45) contrast(1.2) brightness(0.72)',
    layers: [{ background: 'rgba(30,90,80,0.45)', mixBlendMode: 'multiply' }, { background: 'rgba(120,220,200,0.18)', mixBlendMode: 'screen' }],
    vignette: 0.7,
  },
};

// A recorded clip, played from `from` at `rate` frames per frame, with a slow push-in.
export function Footage({ clip, from = 0, rate = 1, reverse = false, grade, push = [1, 1.06], length = 300, style }) {
  const f = useCurrentFrame();
  const n = CLIP_FRAMES[clip];
  const i = reverse ? n - 1 - from - f * rate : from + f * rate;
  const g = GRADES[grade];
  const scale = interpolate(f, [0, length], push, clamp);
  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: color.deep, ...style }}>
      <Img src={clipFrame(clip, i)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${scale})`, filter: g?.filter }} />
      {g?.layers.map((layer, k) => <AbsoluteFill key={k} style={layer} />)}
      {g && <Vignette strength={g.vignette} />}
    </AbsoluteFill>
  );
}

export const Vignette = ({ strength = 0.5 }) => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 70% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,${strength}) 100%)` }} />
);

// Cinema bars for the story shots.
export function Letterbox({ size = 104 }) {
  const bar = { position: 'absolute', left: 0, right: 0, height: size, backgroundColor: '#050807' };
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div style={{ ...bar, top: 0 }} />
      <div style={{ ...bar, bottom: 0 }} />
    </AbsoluteFill>
  );
}

// Moving film grain over everything, from one tiled noise image.
export function Grain({ opacity = 0.07 }) {
  const f = useCurrentFrame();
  const x = Math.floor(random(`gx${f}`) * 512);
  const y = Math.floor(random(`gy${f}`) * 512);
  return (
    <AbsoluteFill style={{ backgroundImage: `url(${staticFile('grain.png')})`, backgroundPosition: `${x}px ${y}px`, opacity, mixBlendMode: 'overlay', pointerEvents: 'none' }} />
  );
}

// Text that arrives word by word: each word rises out of a soft blur. Leaves at `until`.
export function Words({ text, at, until, stagger = 3, rise = 26, style, wordStyle }) {
  const f = useCurrentFrame();
  const out = until == null ? 1 : ramp(f, until - 10, until, 1, 0);
  const words = text.split(' ');
  return (
    <div style={{ opacity: out, ...style }}>
      {words.map((word, i) => {
        const t = ramp(f, at + i * stagger, at + i * stagger + 16, 0, 1, Easing.out(Easing.cubic));
        return (
          <span key={i}>
            <span style={{ display: 'inline-block', opacity: t, transform: `translateY(${(1 - t) * rise}px)`, filter: `blur(${(1 - t) * 10}px)`, ...wordStyle }}>{word}</span>
            {i < words.length - 1 ? ' ' : ''}
          </span>
        );
      })}
    </div>
  );
}

export const headline = {
  fontFamily: serif, fontWeight: 400, color: color.white, letterSpacing: '-0.01em', lineHeight: 1.08,
  textShadow: '0 2px 30px rgba(0,0,0,0.45)',
};
export const eyebrow = {
  fontFamily: sans, fontWeight: 700, fontSize: 22, letterSpacing: '0.32em', textTransform: 'uppercase', color: color.brassLight,
};

// The live product inside a quiet browser window, floating over a blurred copy of itself.
export function BrowserFrame({ clip, from = 0, rate = 1, length, scale = [0.8, 0.85], title = 'Monte Cielo · Lot Directory' }) {
  const f = useCurrentFrame();
  const src = clipFrame(clip, from + f * rate);
  const s = interpolate(f, [0, length], scale, clamp);
  return (
    <AbsoluteFill style={{ backgroundColor: color.deep }}>
      <AbsoluteFill style={{ transform: 'scale(1.15)', filter: 'blur(28px) brightness(0.45) saturate(0.8)' }}>
        <Img src={src} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 40%, rgba(31,74,63,0.35), rgba(5,12,10,0.7))' }} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 1920, height: 1080 + 46, transform: `scale(${s})`, borderRadius: 22, overflow: 'hidden', boxShadow: '0 60px 140px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.08)' }}>
          <div style={{ height: 46, backgroundColor: '#ecebe6', display: 'flex', alignItems: 'center', gap: 10, padding: '0 22px' }}>
            {['#e0675f', '#e6b84f', '#63b268'].map((c) => <div key={c} style={{ width: 15, height: 15, borderRadius: 8, backgroundColor: c }} />)}
            <div style={{ marginLeft: 26, height: 30, padding: '0 22px', borderRadius: 15, backgroundColor: '#fff', display: 'flex', alignItems: 'center', fontFamily: sans, fontSize: 18, color: '#555' }}>{title}</div>
          </div>
          <Img src={src} style={{ width: 1920, height: 1080, display: 'block' }} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

// A caption card for the product scenes: step number in brass, then the line.
export function StepCard({ steps, x = 120, y = 860, numbered = true }) {
  const f = useCurrentFrame();
  const index = steps.reduce((acc, s, i) => (f >= s.at ? i : acc), -1);
  if (index < 0) return null;
  const card = ramp(f, steps[0].at, steps[0].at + 14, 0, 1, Easing.out(Easing.cubic));
  return (
    <div style={{ position: 'absolute', left: x, top: y, opacity: card, transform: `translateY(${(1 - card) * 30}px)`,
      display: 'flex', alignItems: 'center', gap: 26, padding: '24px 40px 24px 30px', borderRadius: 18,
      backgroundColor: 'rgba(11,27,23,0.86)', boxShadow: '0 30px 80px rgba(0,0,0,0.45)', border: '1px solid rgba(216,187,132,0.25)' }}>
      {numbered && <div style={{ fontFamily: serif, fontSize: 54, color: color.brassLight, width: 64, textAlign: 'center' }}>{String(index + 1).padStart(2, '0')}</div>}
      <div style={{ width: numbered ? 1 : 3, height: 56, backgroundColor: numbered ? 'rgba(216,187,132,0.35)' : color.brassLight }} />
      <div style={{ position: 'relative', height: 60, minWidth: 560 }}>
        {steps.map((s, i) => {
          const t = ramp(f, s.at, s.at + 12) - (steps[i + 1] ? ramp(f, steps[i + 1].at, steps[i + 1].at + 8) : 0);
          return (
            <div key={i} style={{ position: 'absolute', left: 0, top: 0, whiteSpace: 'nowrap', opacity: t, transform: `translateY(${(1 - t) * (f < s.at + 12 ? 18 : -18)}px)`,
              fontFamily: serif, fontSize: 50, lineHeight: '60px', color: color.white }}>{s.text}</div>
          );
        })}
      </div>
    </div>
  );
}

// A phone, drawn in CSS, holding a screenshot of the mobile site.
export function Phone({ src, height = 880, style }) {
  const width = height * 0.4615;
  return (
    <div style={{ width, height, borderRadius: height * 0.07, padding: height * 0.014, backgroundColor: '#111615',
      boxShadow: '0 60px 120px rgba(0,0,0,0.55), inset 0 0 0 2px #2c3331, 0 0 0 1px rgba(255,255,255,0.06)', position: 'relative', ...style }}>
      <div style={{ width: '100%', height: '100%', borderRadius: height * 0.058, overflow: 'hidden', position: 'relative', backgroundColor: color.paper, display: 'flex', flexDirection: 'column' }}>
        {/* Status bar, in the site's header colour, so the camera island sits above the page. */}
        <div style={{ height: height * 0.058, flex: 'none', backgroundColor: '#13302a' }} />
        <Img src={src} style={{ width: '100%', flex: 1, minHeight: 0, objectFit: 'cover', objectPosition: 'top' }} />
        <div style={{ position: 'absolute', top: height * 0.014, left: '50%', width: width * 0.3, height: height * 0.034, marginLeft: -width * 0.15, borderRadius: 40, backgroundColor: '#0a0d0c' }} />
      </div>
    </div>
  );
}

// Survey-drone overlay for the "tomorrow" scene: corner marks, a scan line, a grid and readouts.
export function DroneHUD({ length }) {
  const f = useCurrentFrame();
  const scan = (f * 9) % 1080;
  const mono = { fontFamily: sans, fontWeight: 600, fontSize: 22, letterSpacing: '0.18em', color: 'rgba(190,255,236,0.9)' };
  const corner = (pos) => ({ position: 'absolute', width: 70, height: 70, borderColor: 'rgba(190,255,236,0.8)', borderStyle: 'solid', borderWidth: 0, ...pos });
  const progress = Math.min(100, Math.round((f / length) * 100));
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <AbsoluteFill style={{ backgroundImage: 'linear-gradient(rgba(190,255,236,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(190,255,236,0.07) 1px, transparent 1px)', backgroundSize: '120px 120px', backgroundPosition: `0 ${-f * 3}px` }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: scan, height: 2, background: 'rgba(190,255,236,0.45)', boxShadow: '0 0 24px rgba(190,255,236,0.6)' }} />
      <div style={corner({ left: 80, top: 150, borderLeftWidth: 3, borderTopWidth: 3 })} />
      <div style={corner({ right: 80, top: 150, borderRightWidth: 3, borderTopWidth: 3 })} />
      <div style={corner({ left: 80, bottom: 150, borderLeftWidth: 3, borderBottomWidth: 3 })} />
      <div style={corner({ right: 80, bottom: 150, borderRightWidth: 3, borderBottomWidth: 3 })} />
      <div style={{ position: 'absolute', left: 960 - 40, top: 540 - 40, width: 80, height: 80, border: '2px solid rgba(190,255,236,0.6)', borderRadius: 40 }} />
      <div style={{ position: 'absolute', left: 960 - 70, top: 539, width: 140, height: 2, background: 'rgba(190,255,236,0.6)' }} />
      <div style={{ position: 'absolute', left: 959, top: 540 - 70, width: 2, height: 140, background: 'rgba(190,255,236,0.6)' }} />
      <div style={{ ...mono, position: 'absolute', left: 110, top: 180, display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: '#ff5a4f', opacity: Math.floor(f / 15) % 2 ? 0.25 : 1 }} />
        AERIAL SURVEY · CONCEPT
      </div>
      <div style={{ ...mono, position: 'absolute', right: 110, top: 180 }}>MAPPING {String(progress).padStart(3, '0')}%</div>
      <div style={{ ...mono, position: 'absolute', right: 110, bottom: 180 }}>LOT GRID · ALIGNING</div>
    </AbsoluteFill>
  );
}

export const Fill = ({ children, style }) => <AbsoluteFill style={style}>{children}</AbsoluteFill>;
