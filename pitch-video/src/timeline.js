import durations from '../durations.json';
import script from '../script.json';

export const FPS = 30;
export const LEAD = 18; // frames of quiet before each voice line
export const TAIL = 18; // frames of quiet after it
export const CROSSFADE = 15;
const EXTRA = { hook: { before: 30, after: 0 }, close: { before: 0, after: 90 } };

let cursor = 0;
export const SCENES = script.map((line) => {
  const extra = EXTRA[line.id] ?? { before: 0, after: 0 };
  const voiceFrames = Math.ceil(durations[line.id] * FPS);
  const voiceAt = extra.before + LEAD;
  const length = voiceAt + voiceFrames + TAIL + extra.after;
  const scene = { ...line, start: cursor, length, voiceAt, voiceFrames };
  cursor += length;
  return scene;
});

export const TOTAL_FRAMES = cursor;
export const scene = (id) => SCENES.find((s) => s.id === id);
