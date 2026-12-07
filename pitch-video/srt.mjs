// Writes subtitles (out/monte-cielo-pitch.srt) from the narration beats in timeline.json.
import fs from 'node:fs';

const { fps, scenes } = JSON.parse(fs.readFileSync('timeline.json', 'utf8'));
const stamp = (frames) => {
  const ms = Math.round((frames / fps) * 1000);
  const p = (n, w = 2) => String(n).padStart(w, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};
const cues = scenes.flatMap((s) => s.beats.map((b) => [s.start + b.at, s.start + b.at + b.length + 6, b.text]));
fs.mkdirSync('out', { recursive: true });
fs.writeFileSync('out/monte-cielo-pitch.srt', cues.map(([a, z, text], i) => `${i + 1}\n${stamp(a)} --> ${stamp(z)}\n${text}\n`).join('\n'));
console.log(cues.length, 'cues');
