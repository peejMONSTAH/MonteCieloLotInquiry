// Builds timeline.json from the narration timing in voice.json: when each scene starts, how long
// it lasts and when its voice and beats land, in frames at 30 fps. The video and the score both
// read it, so music cues fall exactly on scene changes.
import fs from 'node:fs';

const FPS = 30;
const voice = JSON.parse(fs.readFileSync('voice.json', 'utf8'));
const script = JSON.parse(fs.readFileSync('script.json', 'utf8'));

// Seconds of room before the voice and after it (beyond the voice file's own short tail).
const LEAD = 0.25;
const OVERLAP = 0.3; // the next scene may start under the reverb tail of this one
const EXTRA = {
  open: { before: 2.4 }, // piano alone as the picture fades up
  lost: { after: 0.7 }, // the riser into the reveal
  reveal: { before: 1.3, after: 0.6 }, // the hit and logo before the voice
  walk: { after: 0.4 },
  pocket: { after: 0.3 },
  value: { after: 0.5 },
  close: { after: 3.6 }, // hold on the logo, then fade
};

let cursor = 0;
const scenes = script.scenes.map(({ id }) => {
  const { before = 0, after = 0 } = EXTRA[id] ?? {};
  const timing = voice[id];
  const voiceAt = Math.round((before + LEAD) * FPS);
  const length = Math.round((before + LEAD + timing.length - OVERLAP + after) * FPS);
  const scene = {
    id, start: cursor, length, voiceAt,
    voiceFrames: Math.ceil(timing.length * FPS),
    beats: timing.beats.map((b) => ({ text: b.text, at: voiceAt + Math.round(b.at * FPS), length: Math.round(b.length * FPS) })),
  };
  cursor += length;
  return scene;
});

fs.writeFileSync('timeline.json', JSON.stringify({ fps: FPS, total: cursor, scenes }, null, 1));
for (const s of scenes) console.log(s.id.padEnd(10), (s.start / FPS).toFixed(2).padStart(6), (s.length / FPS).toFixed(2).padStart(6));
console.log('total', (cursor / FPS).toFixed(2), 's');
