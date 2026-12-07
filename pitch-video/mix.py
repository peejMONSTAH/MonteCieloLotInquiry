"""Masters the soundtrack: narration over the score, at broadcast-like levels.

Usage: python mix.py timeline.json public/music.wav public/voice public/soundtrack.wav
The score is already ducked under the voice by music.py; this sets the balance, lifts the voice
with a gentle compressor and a peak limiter, and writes one stereo file the video plays.
"""
import json, sys
import numpy as np
import soundfile as sf
from scipy import signal

timeline = json.load(open(sys.argv[1]))
music, RATE = sf.read(sys.argv[2])
N = len(music)
FPS = timeline['fps']
VOICE_DB = -16.0  # RMS of voiced speech
UNDER_DB = 11.0  # how far the music sits below it while someone speaks

voice = np.zeros(N)
for s in timeline['scenes']:
    v, vr = sf.read(f"{sys.argv[3]}/{s['id']}.wav")
    v = signal.resample_poly(v, RATE // 100, vr // 100)
    i = int((s['start'] + s['voiceAt']) / FPS * RATE)
    v = v[: N - i]
    voice[i: i + len(v)] += v


def follower(x, attack, release, hop=RATE // 200):
    """Peak envelope at 5 ms resolution, held per hop."""
    blocks = np.abs(x[: len(x) // hop * hop]).reshape(-1, hop).max(1)
    blocks = np.append(blocks, np.abs(x[len(blocks) * hop:]).max() if len(x) % hop else [])
    env, level = np.zeros_like(blocks), 0.0
    for k, b in enumerate(blocks):
        level = b if b > level else level * release
        level = level + (b - level) * attack if b > level else level
        env[k] = level
    return np.repeat(env, hop)[: len(x)]


# Voice: 3:1 above -24 dBFS for an even, close delivery, then lift it.
env = follower(voice, 1.0, 0.995)
over = np.maximum(env, 1e-6) / 10 ** (-24 / 20)
gain = np.where(over > 1, over ** (1 / 3 - 1), 1.0)
voice = voice * gain


def rms_db(x):
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)


voiced = np.abs(voice) > 0.02 * np.abs(voice).max()
speaking = follower(voice, 1.0, 0.9995) > 0.05 * np.abs(voice).max()
voice *= 10 ** ((VOICE_DB - rms_db(voice[voiced])) / 20)
music_gain = 10 ** ((VOICE_DB - UNDER_DB - rms_db(music.mean(1)[speaking])) / 20)
mix = music * music_gain + voice[:, None]
# Peak limiter at -1 dBFS with a short release.
peak = follower(np.abs(mix).max(1), 1.0, 0.999)
mix *= np.minimum(1, 0.89 / np.maximum(peak, 1e-6))[:, None]
mix = np.clip(mix, -0.95, 0.95)
sf.write(sys.argv[4], mix.astype(np.float32), RATE)


print(f"voice {rms_db(voice[voiced]):.1f} dB, music under voice {rms_db(mix.mean(1)[speaking] - voice[speaking]):.1f} dB, "
      f"music alone {rms_db(mix.mean(1)[~speaking]):.1f} dB, music gain {music_gain:.2f}, peak {np.abs(mix).max():.2f}")
