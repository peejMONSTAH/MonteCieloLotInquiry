import { AbsoluteFill, Audio, Easing, Img, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { BrowserFrame, DroneHUD, eyebrow, Footage, Grain, headline, Letterbox, Phone, ramp, StepCard, Words } from './kit';
import { color, sans, scene, serif } from './theme';

const XF = 12; // crossfade between scenes, in frames

// One scene of the timeline. It runs a little past its end so the next one can fade in over it.
function Scene({ id, fadeIn = true, last = false, component: Body }) {
  const s = scene(id);
  return (
    <Sequence from={s.start} durationInFrames={s.length + (last ? 0 : XF)} name={id}>
      <FadeIn on={fadeIn}><Body s={s} b={s.beats.map((beat) => beat.at)} /></FadeIn>
    </Sequence>
  );
}

function FadeIn({ on, children }) {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ opacity: on ? ramp(f, 0, XF) : 1 }}>{children}</AbsoluteFill>;
}

const Shade = ({ from = 'bottom', strength = 0.65 }) => (
  <AbsoluteFill style={{ background: `linear-gradient(to ${from === 'bottom' ? 'top' : 'right'}, rgba(5,12,10,${strength}) 0%, rgba(5,12,10,0) 55%)` }} />
);

// A soft pool of shadow behind a line of text, so it reads over pale stone.
const TextShadow = ({ y = 66 }) => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse 48% 22% at 50% ${y}%, rgba(8,10,12,0.55), rgba(8,10,12,0) 100%)` }} />
);

const Center = ({ children, y = 0 }) => (
  <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', transform: `translateY(${y}px)` }}>{children}</AbsoluteFill>
);

// 1. Every visit begins with a name: dusk over the chapel, a lonely piano.
function Open({ s, b }) {
  const f = useCurrentFrame();
  const names = ['A mother.', 'A grandfather.', 'A best friend.'];
  return (
    <AbsoluteFill>
      <Footage clip="opening" grade="dusk" push={[1.02, 1.12]} length={s.length} />
      <Shade strength={0.55} />
      <TextShadow y={66} />
      <Center y={170}>
        <Words text="Every visit begins with a name." at={b[0]} until={b[1] - 2} stagger={4} style={{ ...headline, fontSize: 84, fontStyle: 'italic' }} />
      </Center>
      <Center y={170}>
        <div style={{ display: 'flex', gap: 46, alignItems: 'baseline' }}>
          {names.map((name, i) => (
            <div key={name} style={{ display: 'flex', gap: 46, alignItems: 'baseline' }}>
              {i > 0 && <div style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: color.brassLight, opacity: ramp(f, b[i + 1], b[i + 1] + 10), transform: 'translateY(-18px)' }} />}
              <Words text={name} at={b[i + 1]} stagger={4} style={{ ...headline, fontSize: 84, fontStyle: 'italic', opacity: 1 - 0.45 * ramp(f, b[i + 2] ?? 1e9, (b[i + 2] ?? 1e9) + 12) }} />
            </div>
          ))}
        </div>
      </Center>
      <AbsoluteFill style={{ backgroundColor: '#000', opacity: ramp(f, 0, 55, 1, 0, Easing.out(Easing.quad)) }} />
      <Letterbox />
    </AbsoluteFill>
  );
}

// 2. Lost: cold rows that go on forever, then the screen falls dark before the reveal.
function Lost({ s, b }) {
  const f = useCurrentFrame();
  const shake = `translate(${Math.sin(f * 0.11) * 5}px, ${Math.cos(f * 0.083) * 4}px) scale(1.04)`;
  const findAt = b[3] + Math.round(s.beats[3].length * 0.55);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: shake }}>
        <Footage clip="rows" grade="cold" push={[1, 1.05]} length={180} />
        <Sequence from={178}><Footage clip="rows2" grade="cold" push={[1.05, 1.12]} length={175} /></Sequence>
      </AbsoluteFill>
      <Shade from="left" strength={0.7} />
      <div style={{ position: 'absolute', left: 150, top: 620 }}>
        <Words text="For a first-time visitor," at={b[0]} until={b[1] - 2} style={{ ...eyebrow, color: '#b9c7d6', marginBottom: 18 }} />
        <Words text="the grounds can feel endless." at={b[0] + 30} until={b[1] - 2} style={{ ...headline, fontSize: 78 }} />
      </div>
      <div style={{ position: 'absolute', left: 150, top: 470 }}>
        <Words text="Row after row." at={b[1]} until={b[3] - 2} style={{ ...headline, fontSize: 124 }} />
        <Words text="Path after path." at={b[2]} until={b[3] - 2} style={{ ...headline, fontSize: 124, color: '#c9d4df' }} />
      </div>
      <Center y={150}>
        <div style={{ opacity: ramp(f, s.length - 26, s.length - 12, 1, 0), filter: `blur(${ramp(f, findAt + 20, s.length - 12, 0, 6)}px)` }}>
          <Words text="Impossible to find." at={findAt} stagger={5}
            style={{ ...headline, fontSize: 118, fontStyle: 'italic', letterSpacing: `${ramp(f, findAt, s.length, -0.01, 0.06, Easing.linear)}em` }} />
        </div>
      </Center>
      <AbsoluteFill style={{ backgroundColor: '#000', opacity: ramp(f, s.length - 16, s.length - 5) }} />
      <Letterbox />
    </AbsoluteFill>
  );
}

// 3. The reveal: a flash, the whole park from above, and the product's name.
function Reveal({ s, b }) {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logo = spring({ frame: f - 3, fps, config: { damping: 200 }, durationInFrames: 40 });
  const title = ramp(f, b[1] - 2, b[1] + 22, 0, 1, Easing.out(Easing.cubic));
  return (
    <AbsoluteFill>
      <Footage clip="aerial" grade="bright" push={[1.14, 1]} length={s.length} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 60% 55% at 50% 52%, rgba(6,18,15,0.62), rgba(6,18,15,0.15))' }} />
      <Center y={-250}>
        <Img src={staticFile('logo.png')} style={{ width: 210, opacity: logo, transform: `scale(${0.85 + 0.15 * logo})`, filter: 'drop-shadow(0 8px 30px rgba(0,0,0,0.35))' }} />
      </Center>
      <Center y={20}>
        <Words text="Now, no one has to search alone." at={b[0]} until={b[1] - 3} stagger={4} style={{ ...headline, fontSize: 96 }} />
      </Center>
      <Center y={20}>
        <div style={{ opacity: title }}>
          <div style={{ ...eyebrow, marginBottom: 24, opacity: ramp(f, b[1], b[1] + 14) }}>Introducing</div>
          <div style={{ ...headline, fontSize: 170, lineHeight: 1, transform: `translateY(${(1 - title) * 30}px)`, letterSpacing: `${0.02 - 0.03 * title}em` }}>Monte Cielo</div>
          <div style={{ margin: '34px auto 26px', height: 2, width: 520 * ramp(f, b[1] + 8, b[1] + 40), backgroundColor: color.brassLight }} />
          <div style={{ ...eyebrow, fontSize: 34, letterSpacing: '0.5em', color: color.white, marginRight: '-0.5em' }}>Lot Directory</div>
        </div>
      </Center>
      <AbsoluteFill style={{ backgroundColor: '#fff', opacity: ramp(f, 0, 24, 0.85, 0, Easing.out(Easing.quad)) }} />
      <Letterbox />
    </AbsoluteFill>
  );
}

// 4. Type a name, choose them, and the path appears.
function Search({ s, b }) {
  return (
    <AbsoluteFill>
      <BrowserFrame clip="search_app" length={s.length} scale={[0.8, 0.86]} />
      <StepCard x={1060} y={878} steps={[{ at: b[0], text: 'Type a name' }, { at: b[1], text: 'Choose your loved one' }, { at: b[2] + 10, text: 'A path appears' }]} />
    </AbsoluteFill>
  );
}

// 5. Following the route at walking height: step by step, turn by turn.
function Walk({ s, b }) {
  const f = useCurrentFrame();
  const lines = ['Step by step.', 'Turn by turn.', 'Never lost again.'];
  return (
    <AbsoluteFill>
      <Footage clip="follow" grade="bright" push={[1, 1.08]} length={s.length} />
      <Shade strength={0.6} />
      {lines.map((line, i) => (
        <Center key={line} y={250}>
          <Words text={line} at={b[i]} until={i < 2 ? b[i + 1] - 1 : undefined} stagger={3}
            style={{ ...headline, fontSize: i === 2 ? 132 : 112, fontStyle: i === 2 ? 'italic' : 'normal' }} />
          {i === 2 && <div style={{ margin: '22px auto 0', height: 3, width: 460 * ramp(f, b[2] + 10, b[2] + 34), backgroundColor: color.brassLight }} />}
        </Center>
      ))}
      <Letterbox />
    </AbsoluteFill>
  );
}

// 6. The whole park in 3D: open a block, find a lot, see its price and inquire.
function Explore({ s, b }) {
  const len = s.beats[1].length;
  return (
    <AbsoluteFill>
      <BrowserFrame clip="explore_app" length={s.length} scale={[0.8, 0.85]} />
      <StepCard x={120} y={878} steps={[
        { at: b[0] + 8, text: 'The whole park, in 3D' },
        { at: b[1], text: 'Every available lot' },
        { at: b[1] + Math.round(len * 0.4), text: 'Compare prices' },
        { at: b[1] + Math.round(len * 0.56), text: 'Inquire, day or night' },
      ]} />
    </AbsoluteFill>
  );
}

// 7. Landmarks: the niche walls, then the chapel and its visitor guide.
function Landmarks({ s, b }) {
  const cut = b[1] - 6;
  return (
    <AbsoluteFill>
      <Footage clip="niche" grade="bright" push={[1, 1.06]} length={cut} />
      <Shade strength={0.6} />
      <div style={{ position: 'absolute', left: 150, bottom: 200 }}>
        <Words text="Niche walls" at={b[0] + 4} style={eyebrow} />
        <Words text="True to life." at={b[0] + 10} style={{ ...headline, fontSize: 104, marginTop: 14 }} />
      </div>
      <Letterbox />
      <Sequence from={cut}>
        <FadeIn on><BrowserFrame clip="chapel_app" length={s.length - cut} scale={[0.82, 0.86]} /></FadeIn>
        <StepCard x={120} y={878} numbered={false} steps={[{ at: 10, text: 'A visitor guide at the chapel' }]} />
      </Sequence>
    </AbsoluteFill>
  );
}

// 8. All of it in their pocket.
function Pocket({ s, b }) {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rise = spring({ frame: f - 2, fps, config: { damping: 18, mass: 0.9 } });
  return (
    <AbsoluteFill style={{ backgroundColor: color.deep }}>
      <Footage clip="value" grade="deep" push={[1.1, 1.12]} length={s.length} style={{ filter: 'blur(10px)', transform: 'scale(1.05)' }} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 70% 60%, rgba(176,138,79,0.25), rgba(0,0,0,0) 60%)' }} />
      <div style={{ position: 'absolute', left: 160, top: 420 }}>
        <Words text="On every phone" at={b[0]} style={eyebrow} />
        <Words text="Right in their pocket." at={b[0] + 6} style={{ ...headline, fontSize: 110, marginTop: 18, width: 760 }} />
      </div>
      <div style={{ position: 'absolute', left: 1160, top: 110, transform: `translateY(${(1 - rise) * 900}px) rotate(${(1 - rise) * -8}deg)` }}>
        <Phone src={staticFile('mobile/route.png')} height={900} />
      </div>
    </AbsoluteFill>
  );
}

// 9. What it means for the business.
function Value({ s, b }) {
  const f = useCurrentFrame();
  const items = ['Fewer lost visitors.', 'Fewer calls to the front desk.', 'A showroom that never closes.'];
  return (
    <AbsoluteFill>
      <Footage clip="value" grade="deep" push={[1.06, 1]} length={s.length} />
      {items.map((item, i) => {
        const t = ramp(f, b[i], b[i] + 18, 0, 1, Easing.out(Easing.cubic));
        return (
          <div key={item} style={{ position: 'absolute', left: 150, top: 300 + i * 165, display: 'flex', alignItems: 'baseline', gap: 36, opacity: t, transform: `translateX(${(1 - t) * -40}px)` }}>
            <div style={{ fontFamily: serif, fontSize: 44, color: color.brassLight, width: 70 }}>{String(i + 1).padStart(2, '0')}</div>
            <div style={{ ...headline, fontSize: i === 2 ? 92 : 84, fontStyle: i === 2 ? 'italic' : 'normal' }}>{item}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
}

// 10. Today a prototype; tomorrow drone imagery, surveyed coordinates and every record.
function Future({ s, b }) {
  const f = useCurrentFrame();
  const len = s.beats[1].length;
  const items = [['Real drone imagery', 0.12], ['Surveyed coordinates', 0.37], ['Every name on record', 0.64]];
  return (
    <AbsoluteFill>
      <Footage clip="future" grade="survey" push={[1, 1.05]} length={s.length} />
      <DroneHUD length={s.length} />
      <Center y={0}>
        <div style={{ opacity: ramp(f, b[1] - 10, b[1] - 1, 1, 0) }}>
          <Words text="Today" at={b[0]} style={{ ...eyebrow, color: 'rgba(190,255,236,0.95)' }} />
          <Words text="A working prototype." at={b[0] + 8} style={{ ...headline, fontSize: 110, marginTop: 16 }} />
        </div>
      </Center>
      <Center y={0}>
        <Words text="Tomorrow" at={b[1]} style={{ ...eyebrow, color: 'rgba(190,255,236,0.95)', marginBottom: 26 }} />
        {items.map(([item, at]) => (
          <Words key={item} text={item} at={b[1] + Math.round(len * at)} style={{ ...headline, fontSize: 86, lineHeight: 1.2 }} />
        ))}
      </Center>
      <Letterbox />
    </AbsoluteFill>
  );
}

// 11. The promise, then the name.
function Close({ s, b }) {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const card = b[2] - 16;
  const logo = spring({ frame: f - card - 4, fps, config: { damping: 200 }, durationInFrames: 45 });
  return (
    <AbsoluteFill>
      <Footage clip="opening" reverse rate={0.9} grade="dusk" push={[1.12, 1.02]} length={card} />
      <Shade strength={0.6} />
      <TextShadow y={68} />
      <Center y={150}>
        <Words text="Because no one should ever get lost" at={b[0]} until={card + 6} stagger={3} style={{ ...headline, fontSize: 78 }} />
        <Words text="on the way to someone they love." at={b[1]} until={card + 6} stagger={4} style={{ ...headline, fontSize: 78, fontStyle: 'italic', color: '#f3dfbd', marginTop: 10 }} />
      </Center>
      <Letterbox />
      <AbsoluteFill style={{ opacity: ramp(f, card, card + 20), background: `radial-gradient(ellipse at 50% 45%, ${color.canopy}, ${color.deep} 70%)` }}>
        <Center y={-30}>
          <Img src={staticFile('logo.png')} style={{ width: 250, opacity: logo, transform: `translateY(${(1 - logo) * 20}px)` }} />
          <div style={{ ...headline, fontSize: 132, marginTop: 34, opacity: ramp(f, card + 10, card + 34), textShadow: 'none' }}>Monte Cielo</div>
          <div style={{ ...eyebrow, fontSize: 30, letterSpacing: '0.55em', marginTop: 20, marginRight: '-0.55em', opacity: ramp(f, card + 20, card + 44) }}>Eternal Gardens</div>
          <div style={{ margin: '50px auto 30px', height: 1, width: 380 * ramp(f, card + 34, card + 64), backgroundColor: 'rgba(216,187,132,0.55)' }} />
          <div style={{ fontFamily: sans, fontSize: 26, letterSpacing: '0.08em', color: 'rgba(251,250,246,0.72)', opacity: ramp(f, card + 50, card + 72) }}>
            Lot Directory · Find a loved one · Explore available lots
          </div>
        </Center>
      </AbsoluteFill>
      <AbsoluteFill style={{ backgroundColor: '#000', opacity: ramp(f, s.length - 30, s.length - 2) }} />
    </AbsoluteFill>
  );
}

export function Pitch() {
  return (
    <AbsoluteFill style={{ backgroundColor: '#000', fontFamily: sans }}>
      <Audio src={staticFile('soundtrack.wav')} />
      <Scene id="open" fadeIn={false} component={Open} />
      <Scene id="lost" component={Lost} />
      <Scene id="reveal" fadeIn={false} component={Reveal} />
      <Scene id="search" component={Search} />
      <Scene id="walk" component={Walk} />
      <Scene id="explore" component={Explore} />
      <Scene id="landmarks" component={Landmarks} />
      <Scene id="pocket" component={Pocket} />
      <Scene id="value" component={Value} />
      <Scene id="future" component={Future} />
      <Scene id="close" last component={Close} />
      <Grain />
    </AbsoluteFill>
  );
}
