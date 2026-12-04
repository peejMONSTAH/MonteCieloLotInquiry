import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { Background } from './components';
import { Block, Close, Hook, Interments, Mobile, Overview, Search, Wall } from './scenes';
import { color, sans } from './theme';
import { CROSSFADE, SCENES, TOTAL_FRAMES } from './timeline';

const VIEWS = { hook: Hook, overview: Overview, block: Block, interments: Interments, search: Search, wall: Wall, mobile: Mobile, close: Close };

// Splits a line into caption chunks and spreads them over the voice by length.
function captions(scene) {
  const parts = scene.text.match(/[^.!?:,]+[.!?:,]?/g).map((p) => p.trim()).filter(Boolean);
  const chunks = [];
  parts.forEach((p) => {
    const last = chunks.at(-1);
    if (last && (last.length + p.length < 70) && !/[.!?]$/.test(last)) chunks[chunks.length - 1] = `${last} ${p}`;
    else chunks.push(p);
  });
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  let at = scene.voiceAt;
  return chunks.map((text) => {
    const length = Math.round((text.length / total) * scene.voiceFrames);
    const cue = { text, from: at, to: at + length };
    at += length;
    return cue;
  });
}

function Caption({ cues, dark }) {
  const frame = useCurrentFrame();
  const cue = cues.find((c) => frame >= c.from && frame < c.to + 6);
  if (!cue) return null;
  const opacity = interpolate(frame, [cue.from, cue.from + 6, cue.to, cue.to + 6], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 42 }}>
      <div style={{ opacity, maxWidth: 1300, padding: '14px 28px', borderRadius: 16, background: dark ? 'rgba(255,255,255,.08)' : 'rgba(20,48,42,.86)', color: color.ivory, fontFamily: sans, fontSize: 30, lineHeight: 1.35, textAlign: 'center' }}>
        {cue.text}
      </div>
    </AbsoluteFill>
  );
}

function SceneFade({ children, fadeIn }) {
  const frame = useCurrentFrame();
  return <AbsoluteFill style={{ opacity: fadeIn ? interpolate(frame, [0, CROSSFADE], [0, 1], { extrapolateRight: 'clamp' }) : 1 }}>{children}</AbsoluteFill>;
}

export function Pitch() {
  return (
    <AbsoluteFill style={{ background: color.paper }}>
      <Background />
      {SCENES.map((scene, i) => {
        const View = VIEWS[scene.id];
        const tail = i === SCENES.length - 1 ? 0 : CROSSFADE; // keeps running under the next scene's fade-in
        return (
          <Sequence key={scene.id} from={scene.start} durationInFrames={scene.length + tail} name={scene.id}>
            <SceneFade fadeIn={i > 0}><View /></SceneFade>
            <Caption cues={captions(scene)} dark={scene.id === 'close'} />
            <Sequence from={scene.voiceAt} durationInFrames={scene.voiceFrames + 10}>
              <Audio src={staticFile(`voice/${scene.id}.wav`)} volume={1} />
            </Sequence>
          </Sequence>
        );
      })}
      <Audio src={staticFile('music.wav')} volume={(f) => interpolate(f, [0, 45, TOTAL_FRAMES - 90, TOTAL_FRAMES], [0, 0.16, 0.16, 0], { extrapolateRight: 'clamp' })} />
    </AbsoluteFill>
  );
}
