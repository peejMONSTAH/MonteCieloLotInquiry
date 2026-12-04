import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { BrowserFrame, Chip, FeatureLayout, Monogram, Phone, Shot, fadeBetween, rise } from './components';
import { color, sans, serif } from './theme';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };

export function Hook() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const titleOut = interpolate(frame, [190, 230], [1, 0], clamp);
  const app = spring({ frame: frame - 200, fps, config: { damping: 200, mass: 1.2 } });
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(1100px 800px at 50% 40%, ${color.forest} 0%, ${color.canopy} 55%, ${color.deep} 100%)`, opacity: interpolate(frame, [200, 250], [1, 0], clamp) }} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: titleOut, transform: `translateY(${(1 - titleOut) * -40}px)` }}>
        <div style={{ ...rise(frame, fps, 8, 30), transform: `${rise(frame, fps, 8, 30).transform} scale(${0.9 + 0.1 * spring({ frame: frame - 8, fps, config: { damping: 200 } })})` }}>
          <Monogram size={120} />
        </div>
        <div style={{ ...rise(frame, fps, 22), marginTop: 34, fontFamily: sans, fontSize: 22, fontWeight: 600, letterSpacing: '0.32em', textTransform: 'uppercase', color: color.brassLight }}>Memorial Park</div>
        <div style={{ ...rise(frame, fps, 30), marginTop: 14, fontFamily: serif, fontWeight: 600, fontSize: 150, lineHeight: 1, color: color.ivory, letterSpacing: '-0.01em' }}>Cemetery Lot Map</div>
        <div style={{ ...rise(frame, fps, 48), marginTop: 26, fontFamily: sans, fontSize: 32, color: 'rgba(251,250,246,.7)' }}>A calmer way to find a place of rest.</div>
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', paddingBottom: 60 }}>
        <div style={{ opacity: app, transform: `perspective(2400px) translateY(${(1 - app) * 260}px) rotateX(${(1 - app) * 28}deg) scale(${0.88 + app * 0.12})` }}>
          <BrowserFrame width={1440}>
            {(w, h) => <Shot src="overview" width={w} height={h} keys={[{ f: 200, x: 0.5, y: 0.5, s: 1 }, { f: 400, x: 0.55, y: 0.48, s: 1.08 }]} />}
          </BrowserFrame>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

function Counter({ to, from = 0, start, label, suffix = '' }) {
  const frame = useCurrentFrame();
  const value = Math.round(interpolate(frame, [start, start + 45], [from, to], { ...clamp, easing: (t) => 1 - (1 - t) ** 3 }));
  return (
    <div>
      <div style={{ fontFamily: serif, fontWeight: 600, fontSize: 64, lineHeight: 1, color: color.canopy }}>{value.toLocaleString('en-US')}{suffix}</div>
      <div style={{ marginTop: 6, fontFamily: sans, fontSize: 19, color: color.muted }}>{label}</div>
    </div>
  );
}

export function Overview() {
  return (
    <FeatureLayout eyebrow="Interactive map" title="Every lot, at a glance."
      body="The whole memorial park on one calm, zoomable map."
      aside={<div style={{ display: 'flex', gap: 44 }}>
        <Counter to={28} start={40} label="blocks" />
        <Counter to={2688} start={55} label="lots" />
        <Counter to={1349} start={70} label="available now" />
      </div>}
      chips={['Live availability', 'Prices per block']}>
      {(w, h) => <Shot src="overview" width={w} height={h} keys={[
        { f: 0, x: 0.5, y: 0.5, s: 1 }, { f: 110, x: 0.62, y: 0.5, s: 1.35 },
        { f: 230, x: 0.14, y: 0.62, s: 2.0 }, { f: 330, x: 0.14, y: 0.92, s: 2.1 }, { f: 420, x: 0.14, y: 0.92, s: 2.15 },
      ]} />}
    </FeatureLayout>
  );
}

export function Block() {
  const frame = useCurrentFrame();
  return (
    <FeatureLayout eyebrow="Lot plans" title="Glide into any block."
      body="Filter by status, open any lot, and inquire in seconds."
      chips={['Status filters', 'Price & details', 'Instant inquiries']}>
      {(w, h) => <>
        <Shot src="overview" width={w} height={h} keys={[{ f: 0, x: 0.62, y: 0.5, s: 1.3 }, { f: 45, x: 0.67, y: 0.49, s: 3.2 }]} />
        <Shot src="block" width={w} height={h} style={{ opacity: fadeBetween(frame, 38, 125, 14) }}
          keys={[{ f: 38, x: 0.62, y: 0.5, s: 1.25 }, { f: 125, x: 0.6, y: 0.5, s: 1.05 }]} />
        <Shot src="lot" width={w} height={h} style={{ opacity: fadeBetween(frame, 112, 215, 14) }}
          keys={[{ f: 112, x: 0.7, y: 0.45, s: 1.1 }, { f: 200, x: 0.86, y: 0.42, s: 1.55 }]} />
        <Shot src="inquiry" width={w} height={h} style={{ opacity: interpolate(frame, [200, 214], [0, 1], clamp) }}
          keys={[{ f: 200, x: 0.86, y: 0.45, s: 1.55 }, { f: 320, x: 0.86, y: 0.62, s: 1.7 }]} />
      </>}
    </FeatureLayout>
  );
}

const SLOTS = [
  { count: 0, label: 'Available', tone: color.available },
  { count: 1, label: 'Partially occupied', tone: color.partial },
  { count: 2, label: 'Partially occupied', tone: color.partial },
  { count: 3, label: 'Partially occupied', tone: color.partial },
  { count: 4, label: 'Occupied', tone: color.occupied },
];

export function Interments() {
  const frame = useCurrentFrame();
  const stage = Math.min(4, Math.max(0, Math.floor((frame - 40) / 42)));
  const { count, label, tone } = SLOTS[stage];
  return (
    <FeatureLayout eyebrow="Interments" title="Up to four in every lot."
      body="Every interment is recorded, so remaining space is always clear."
      aside={<div style={{ padding: 28, borderRadius: 26, background: '#fff', border: `1px solid ${color.line}`, boxShadow: '0 10px 30px -14px rgba(20,48,42,.25)' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <span style={{ fontFamily: sans, fontSize: 21, fontWeight: 600, color: tone === color.partial ? '#5e4391' : tone === color.occupied ? '#a13329' : '#156146' }}>{label}</span>
          <span style={{ fontFamily: serif, fontSize: 52, fontWeight: 600, color: color.ink }}>{count}<span style={{ fontSize: 28, color: color.muted }}> of 4</span></span>
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
          {[0, 1, 2, 3].map((i) => <span key={i} style={{ flex: 1, height: 16, borderRadius: 8, background: i < count ? tone : '#ebe6da', transition: 'none' }} />)}
        </div>
      </div>}>
      {(w, h) => <Shot src="partial" width={w} height={h} keys={[{ f: 0, x: 0.6, y: 0.5, s: 1 }, { f: 70, x: 0.86, y: 0.42, s: 1.9 }, { f: 300, x: 0.86, y: 0.45, s: 1.95 }]} />}
    </FeatureLayout>
  );
}

function TypedField({ text, start }) {
  const frame = useCurrentFrame();
  const shown = text.slice(0, Math.max(0, Math.floor((frame - start) / 3)));
  const caret = Math.floor(frame / 15) % 2 === 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '18px 22px', borderRadius: 18, background: '#fff', border: `1.5px solid ${color.forest}`, boxShadow: '0 0 0 6px rgba(31,74,63,.08)', fontFamily: sans, fontSize: 28, color: color.ink }}>
      <svg width="26" height="26" viewBox="0 0 20 20" fill="none" stroke={color.muted} strokeWidth="1.6" strokeLinecap="round"><circle cx="10" cy="7" r="3.5" /><path d="M3.5 17c.8-3.3 3.4-5 6.5-5s5.7 1.7 6.5 5" /></svg>
      <span>{shown}<span style={{ opacity: caret ? 1 : 0, color: color.brass }}>|</span></span>
    </div>
  );
}

export function Search() {
  const frame = useCurrentFrame();
  return (
    <FeatureLayout eyebrow="Find a loved one" title="From the gate to the exact lot."
      aside={<TypedField text="Maria Santos" start={40} />}
      chips={['Instant suggestions', 'Animated route', 'Turn-by-turn', 'Walking time']}>
      {(w, h) => <>
        <Shot src="search" width={w} height={h} keys={[{ f: 0, x: 0.5, y: 0.5, s: 1 }, { f: 90, x: 0.15, y: 0.6, s: 2.0 }, { f: 200, x: 0.15, y: 0.62, s: 2.1 }]} />
        <Shot src="route" width={w} height={h} style={{ opacity: interpolate(frame, [190, 206], [0, 1], clamp) }} keys={[
          { f: 190, x: 0.55, y: 0.5, s: 1 }, { f: 235, x: 0.68, y: 0.13, s: 2.4 }, { f: 285, x: 0.645, y: 0.33, s: 2.4 },
          { f: 345, x: 0.6, y: 0.78, s: 2.4 }, { f: 400, x: 0.17, y: 0.6, s: 1.85 }, { f: 470, x: 0.5, y: 0.5, s: 1.04 },
        ]} />
      </>}
    </FeatureLayout>
  );
}

export function Wall() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const up = spring({ frame: frame - 62, fps, config: { damping: 18, mass: 1, stiffness: 60 } });
  return (
    <FeatureLayout eyebrow="Apartment blocks" title="Niche walls, standing tall."
      body="Select block N and the wall rises into view, level by level, with a person for scale."
      chips={['Two faces', 'Every level', 'Tap any niche']}>
      {(w, h) => <>
        <Shot src="overview" width={w} height={h} keys={[{ f: 0, x: 0.6, y: 0.5, s: 1.1 }, { f: 60, x: 0.8, y: 0.44, s: 3.4 }]} />
        <div style={{ position: 'absolute', inset: 0, opacity: interpolate(frame, [52, 66], [0, 1], clamp), background: 'linear-gradient(180deg,#dfe8ea,#f6f3ec)' }} />
        <div style={{ position: 'absolute', inset: 0, opacity: interpolate(frame, [60, 80], [0, 1], clamp), transformOrigin: '50% 80%', transform: `perspective(1600px) rotateX(${(1 - up) * 80}deg)` }}>
          <Shot src="wall" width={w} height={h} keys={[{ f: 60, x: 0.64, y: 0.48, s: 1.45 }, { f: 200, x: 0.64, y: 0.5, s: 1.55 }, { f: 265, x: 0.49, y: 0.55, s: 2.3 }, { f: 380, x: 0.49, y: 0.55, s: 2.35 }]} />
        </div>
      </>}
    </FeatureLayout>
  );
}

export function Mobile() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const phones = spring({ frame: frame - 6, fps, config: { damping: 200 } });
  const admin = spring({ frame: frame - 130, fps, config: { damping: 200 } });
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: 110, top: 0, bottom: 120, width: 560, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ ...rise(frame, fps, 4), fontFamily: sans, fontSize: 18, fontWeight: 600, letterSpacing: '0.2em', textTransform: 'uppercase', color: color.brass }}>Everywhere</div>
        <div style={{ ...rise(frame, fps, 9), marginTop: 18, fontFamily: serif, fontWeight: 600, fontSize: 80, lineHeight: 1.02, color: color.canopy }}>Phone-ready.<br />Staff-ready.</div>
        <div style={{ ...rise(frame, fps, 14), marginTop: 24, fontFamily: sans, fontSize: 26, lineHeight: 1.5, color: color.muted }}>Built for visitors on the go, with tools for the office.</div>
        <div style={{ marginTop: 34, display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          {['Responsive design', 'Admin lot tracing', 'JSON import & export', 'API-ready'].map((c, i) => <Chip key={c} style={rise(frame, fps, i < 1 ? 22 : 130 + i * 8, 20)}>{c}</Chip>)}
        </div>
      </div>
      <div style={{ position: 'absolute', right: 140 + admin * 470, top: 120, zIndex: 2, display: 'flex', gap: 36, opacity: phones, transformOrigin: '100% 0', transform: `translateY(${(1 - phones) * 120 + admin * 60}px) scale(${1 - admin * 0.14})` }}>
        <Phone src="mobile" width={300} style={{ transform: 'rotate(-3deg)' }} />
        <Phone src="mobile-route" width={300} style={{ transform: 'translateY(40px) rotate(2deg)' }} />
      </div>
      <div style={{ position: 'absolute', right: 70, top: 260, opacity: admin, transform: `translateX(${(1 - admin) * 200}px)` }}>
        <BrowserFrame width={760}>{(w, h) => <Shot src="admin" width={w} height={h} keys={[{ f: 130, x: 0.3, y: 0.5, s: 1.2 }, { f: 320, x: 0.15, y: 0.62, s: 1.7 }]} />}</BrowserFrame>
      </div>
    </AbsoluteFill>
  );
}

export function Close() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const out = interpolate(frame, [200, 230], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ background: `radial-gradient(1100px 800px at 50% 40%, ${color.forest} 0%, ${color.canopy} 55%, ${color.deep} 100%)` }}>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: out }}>
        <div style={rise(frame, fps, 4, 30)}><Monogram size={110} /></div>
        <div style={{ ...rise(frame, fps, 12), marginTop: 30, fontFamily: serif, fontWeight: 600, fontSize: 130, color: color.ivory, lineHeight: 1 }}>Cemetery Lot Map</div>
        <div style={{ ...rise(frame, fps, 34), marginTop: 22, fontFamily: serif, fontStyle: 'italic', fontWeight: 500, fontSize: 46, color: color.brassLight }}>Helping every family find their way.</div>
        <div style={{ ...rise(frame, fps, 70), marginTop: 56, display: 'flex', gap: 28, fontFamily: sans, fontSize: 22, color: 'rgba(251,250,246,.65)' }}>
          {['Interactive map', 'Loved-one search', 'Walking directions', 'Niche walls', 'Admin tools'].map((t, i) => (
            <span key={t} style={{ display: 'flex', alignItems: 'center', gap: 28 }}>{i > 0 && <span style={{ width: 5, height: 5, borderRadius: 3, background: color.brassLight }} />}{t}</span>
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
