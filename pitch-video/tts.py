"""Narration: each scene is a list of beats, each spoken at its own pace with a set pause after it.

Usage: KOKORO_MODELS=path/ python tts.py script.json public/voice
Writes one WAV per scene, and voice.json with each scene's length and beat start times,
which the video uses to time on-screen words and the score uses to place its cues.
"""
import json, os, sys
import numpy as np
import soundfile as sf
from scipy import signal
from kokoro_onnx import Kokoro

models = os.environ.get('KOKORO_MODELS', 'models/')
kokoro = Kokoro(models + 'kokoro.onnx', models + 'voices.bin')
script = json.load(open(sys.argv[1]))
out_dir = sys.argv[2]
RATE = 24000


def trim(samples, rate):
    idx = np.where(np.abs(samples) > 0.008)[0]
    return samples[max(0, idx[0] - int(0.03 * rate)): idx[-1] + int(0.08 * rate)]


def warm(x, rate):
    # Clean the low rumble, add a little body around 180 Hz and air above 9 kHz.
    x = signal.sosfilt(signal.butter(2, 70, 'highpass', fs=rate, output='sos'), x)
    body = signal.sosfilt(signal.butter(2, [120, 260], 'bandpass', fs=rate, output='sos'), x)
    air = signal.sosfilt(signal.butter(2, 9000, 'highpass', fs=rate, output='sos'), x)
    x = x + 0.22 * body + 0.15 * air
    # A small, soft room so the voice sits in the score rather than on top of it.
    rng = np.random.default_rng(3)
    n = int(0.45 * rate)
    ir = rng.standard_normal(n) * np.exp(-np.arange(n) / (0.09 * rate))
    ir = signal.sosfilt(signal.butter(2, 5000, 'lowpass', fs=rate, output='sos'), ir)
    ir /= np.sqrt(np.sum(ir ** 2))
    wet = signal.fftconvolve(x, ir)[: len(x) + n]
    wet = np.pad(wet, (0, len(x) + n - len(wet)))
    y = np.concatenate([x, np.zeros(n)]) + 0.11 * wet
    return y


timing = {}
for scene in script['scenes']:
    parts, beats, cursor = [], [], 0.0
    for beat in scene['beats']:
        samples, rate = kokoro.create(beat['text'], voice=beat.get('voice', script['voice']), speed=beat['speed'], lang='en-us')
        assert rate == RATE
        samples = trim(samples, rate)
        beats.append({'text': beat['text'], 'at': round(cursor, 3), 'length': round(len(samples) / rate, 3)})
        parts += [samples, np.zeros(int(beat['pause'] * rate))]
        cursor += len(samples) / rate + beat['pause']
    voice = warm(np.concatenate(parts), RATE)
    # Even loudness across scenes (RMS of the voiced parts), with a safe peak.
    voiced = voice[np.abs(voice) > 0.02]
    voice *= 0.085 / np.sqrt(np.mean(voiced ** 2))
    voice /= max(1.0, np.max(np.abs(voice)) / 0.97)
    sf.write(f"{out_dir}/{scene['id']}.wav", voice.astype(np.float32), RATE)
    timing[scene['id']] = {'length': round(len(voice) / RATE, 3), 'beats': beats}
    print(f"{scene['id']:10s} {timing[scene['id']]['length']:6.2f}s", flush=True)

json.dump(timing, open('voice.json', 'w'), indent=1)
print('total', round(sum(t['length'] for t in timing.values()), 1))
