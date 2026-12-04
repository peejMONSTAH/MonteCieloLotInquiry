# Cemetery Lot Map: pitch video

A 94-second Remotion video (1920 × 1080, 30 fps) presenting the app's features. Narration uses Kokoro, an open-weight neural text-to-speech model that runs locally. The background music is a synthesised ambient pad.

## Files

- `script.json`: the narration, one entry per scene, with the voice for each line.
- `public/voice/*.wav`: generated narration, one file per scene. `durations.json` holds their lengths, which set the scene timing.
- `public/shots/*.png`: screenshots of the app at 4K (desktop) and 3× (phone).
- `public/music.wav`: background music bed.
- `src/scenes.jsx`: the eight scenes and their camera moves. `src/Pitch.jsx`: timeline, subtitles and audio.

## Preview and render

```sh
export PATH=/path/to/node22/bin:$PATH
npm run studio          # live preview in the browser
npm run render          # writes out/cemetery-lot-map-pitch.mp4
```

Rendering uses the system Chrome (`remotion.config.js`).

## Change the narration

1. Edit `script.json`. Voices used: `af_heart` (female) and `am_michael` (male). Kokoro has other voices, such as `af_bella`, `bf_emma` and `bm_george`.
2. Regenerate the audio with Kokoro. Run `pip install kokoro-onnx soundfile` (Python 3.10 or later), and download `kokoro-v1.0.fp16.onnx` and `voices-v1.0.bin` from the kokoro-onnx releases, saved as `kokoro.onnx` and `voices.bin`. Then run:
   `KOKORO_MODELS=/folder/with/models/ python tts.py script.json public/voice`
   This writes the WAV files and `durations.json`. `music.py` regenerates the music bed: `python music.py public/music.wav 98`.
3. Scene lengths follow the new durations automatically. Re-check camera keyframes in `src/scenes.jsx` if a line gets much longer or shorter.

## Update the screenshots

Replace the PNGs in `public/shots/` with new captures of the same views, at the same size (3840 × 2160 desktop, 1170 × 2532 phone).
