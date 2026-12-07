# Monte Cielo Lot Directory: pitch film

A 90-second commercial-style pitch for Monte Cielo Eternal Gardens. Every shot is footage of the
real 3D prototype; the narration, the score and the film are all generated from the files here.

**Story:** a name → the fear of getting lost → the reveal → search and walking directions →
the park in 3D (available lots, prices, inquiries) → niche walls and the chapel guide → on a
phone → what it means for the business → drone imagery and real records next → the promise
and the logo.

## Pipeline

| Step | File | Output |
| --- | --- | --- |
| Script: what is said, beat by beat, with pace and pauses | `script.json` | |
| Narration (Kokoro TTS, voice `af_heart`) | `tts.py` | `public/voice/*.wav`, `voice.json` |
| Timing: when every scene and beat lands (30 fps, 90 s) | `plan.mjs` | `timeline.json` |
| Footage: frame-by-frame recording of the live app | `capture.mjs` | `public/clips/<clip>/NNNN.jpg` |
| Score: original music cued to the timeline, ducked under the voice | `music.py` | `public/music.wav` |
| Mix: voice at -16 dB RMS, music 11 dB under it, limited | `mix.py` | `public/soundtrack.wav` |
| Film | `src/` (Remotion) | `out/monte-cielo-pitch.mp4` |
| Subtitles | `srt.mjs` | `out/monte-cielo-pitch.srt` |

## Rebuilding

Python tools need `kokoro-onnx soundfile scipy numpy` and the Kokoro model files.

```sh
KOKORO_MODELS=path/to/models/ python tts.py script.json public/voice
node plan.mjs
# Footage: the app's dev server on :5175 (npm run dev -- --port 5175 in the project root) and
# Chrome with remote debugging and software WebGL:
#   google-chrome --headless=new --remote-debugging-port=9333 --use-angle=swiftshader --enable-unsafe-swiftshader
node capture.mjs                      # or name clips: node capture.mjs follow niche
python music.py timeline.json public/music.wav public/voice
python mix.py timeline.json public/music.wav public/voice public/soundtrack.wav
npm run render
node srt.mjs
```

Changing a line of narration: edit `script.json`, then rerun TTS, plan, music, mix and render.
Footage only needs recapturing if a clip's length changes (`CLIP_FRAMES` in `src/theme.js`).

`capture.mjs` relies on the development-only hook `window.__capture` in
`src/components/three/Scene.jsx`, which drives the camera and renders one frame at a time; it is
not present in production builds. Full-screen 3D shots read the WebGL canvas directly (about
0.5 s a frame with software rendering); shots with the interface use page screenshots (slower).

Mobile screens in `public/mobile/` are screenshots of the site at 390 × 844 (3× scale).
