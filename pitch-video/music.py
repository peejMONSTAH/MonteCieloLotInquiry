"""Original score for the pitch, built note by note and timed to timeline.json.

Usage: python music.py timeline.json public/music.wav [public/voice]
The arc follows the story: a lonely piano for the names, a dark drone and heartbeat while the
visitor is lost, a riser and a hit for the reveal, a warm pulse through the product, a lift for
the value, then the piano again to resolve on the logo. When the voice folder is given, the
music dips under the narration (sidechain), so the mix needs no further ducking.
"""
import json, sys
import numpy as np
import soundfile as sf
from scipy import signal

RATE = 44100
timeline = json.load(open(sys.argv[1]))
FPS = timeline['fps']
TOTAL = timeline['total'] / FPS
N = int(TOTAL * RATE) + RATE
S = {s['id']: s['start'] / FPS for s in timeline['scenes']}
rng = np.random.default_rng(7)

dry = np.zeros((N, 2))
wet = np.zeros((N, 2))  # reverb send


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def place(x, at, pan=0.0, send=0.3, gain=1.0):
    """Mix a mono or stereo sound into the buses at a time in seconds."""
    i = int(at * RATE)
    if i >= N or len(x) == 0:
        return
    x = x[: N - i] * gain
    if x.ndim == 1:
        left, right = np.sqrt(0.5 * (1 - pan)), np.sqrt(0.5 * (1 + pan))
        x = np.stack([x * left, x * right], axis=1)
    dry[i: i + len(x)] += x
    wet[i: i + len(x)] += x * send


def lp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, 'lowpass', fs=RATE, output='sos'), x, axis=0)


def hp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, 'highpass', fs=RATE, output='sos'), x, axis=0)


def piano(m, dur=3.5, vel=0.5):
    """Felt piano: harmonics that fade faster the higher they are, a soft hammer and slight stretch."""
    f = hz(m)
    t = np.arange(int(dur * RATE)) / RATE
    x = np.zeros_like(t)
    for k in range(1, 9):
        fk = f * k * (1 + 0.0004 * k * k)
        if fk > 12000:
            break
        decay = (1.6 + 2.2 * (m < 55)) / (1 + 0.55 * (k - 1))
        x += (0.6 ** (k - 1)) * np.sin(2 * np.pi * fk * t + k) * np.exp(-t / decay)
    x *= np.minimum(1, t / 0.004) * (0.35 + 0.65 * vel)
    hammer = lp(rng.standard_normal(int(0.02 * RATE)) * np.exp(-np.arange(int(0.02 * RATE)) / 90), 2500)
    x[: len(hammer)] += 0.08 * hammer * vel
    x *= np.minimum(1, (dur - t) / 0.3)
    return lp(x, 900 + 3600 * vel) * 0.32


def pluck(m, dur=0.9, bright=0.6):
    f = hz(m)
    t = np.arange(int(dur * RATE)) / RATE
    x = sum((0.5 ** (k - 1)) * np.sin(2 * np.pi * f * k * t) * np.exp(-t * (5 + 4 * k)) for k in range(1, 6))
    return lp(x * np.minimum(1, t / 0.003), 1500 + 4000 * bright) * 0.16


def ensemble(chord, dur, cutoff=1800, attack=1.2, release=1.5, voices=3, vibrato=True):
    """Strings and pads: detuned saws, slow bow, gentle vibrato; stereo by spreading the voices."""
    n = int((dur + release) * RATE)
    t = np.arange(n) / RATE
    out = np.zeros((n, 2))
    for j, m in enumerate(chord):
        for v in range(voices):
            det = (v - (voices - 1) / 2) * 0.12
            f = hz(m + det / 10) * (1 + (0.0025 * np.sin(2 * np.pi * (5.1 + v * 0.3) * t + j) if vibrato else 0))
            phase = 2 * np.pi * np.cumsum(f) / RATE + rng.uniform(0, 6)
            saw = 2 * ((phase / (2 * np.pi)) % 1) - 1
            pan = np.clip((v - (voices - 1) / 2) * 0.6 + (j - len(chord) / 2) * 0.08, -1, 1)
            out[:, 0] += saw * np.sqrt(0.5 * (1 - pan))
            out[:, 1] += saw * np.sqrt(0.5 * (1 + pan))
    env = np.minimum(1, t / attack) ** 1.6 * np.clip((dur + release - t) / release, 0, 1) ** 1.3
    out = lp(out, cutoff, 2) * env[:, None]
    return out / (len(chord) * voices) * 0.55


def sub(m, dur, attack=0.05):
    t = np.arange(int(dur * RATE)) / RATE
    x = np.sin(2 * np.pi * hz(m) * t) + 0.25 * np.sin(4 * np.pi * hz(m) * t)
    return x * np.minimum(1, t / attack) * np.clip((dur - t) / 0.25, 0, 1) * 0.22


def kick(vel=1.0):
    t = np.arange(int(0.5 * RATE)) / RATE
    f = 45 + 75 * np.exp(-t / 0.035)
    x = np.sin(2 * np.pi * np.cumsum(f) / RATE) * np.exp(-t / 0.16)
    click = hp(rng.standard_normal(len(t)), 2000) * np.exp(-t / 0.004) * 0.15
    return (x + click) * 0.42 * vel


def heartbeat():
    t = np.arange(int(0.6 * RATE)) / RATE
    one = np.sin(2 * np.pi * np.cumsum(38 + 30 * np.exp(-t / 0.05)) / RATE) * np.exp(-t / 0.11)
    x = one.copy()
    lag = int(0.24 * RATE)
    x[lag:] += 0.7 * one[: len(x) - lag]
    return lp(x, 160) * 0.55


def shaker(vel=1.0):
    t = np.arange(int(0.09 * RATE)) / RATE
    x = signal.sosfilt(signal.butter(2, [6000, 12000], 'bandpass', fs=RATE, output='sos'), rng.standard_normal(len(t)))
    return x * np.minimum(1, t / 0.012) * np.exp(-t / 0.025) * 0.09 * vel


def snap():
    t = np.arange(int(0.3 * RATE)) / RATE
    x = signal.sosfilt(signal.butter(2, [900, 5000], 'bandpass', fs=RATE, output='sos'), rng.standard_normal(len(t)))
    return x * np.exp(-t / 0.05) * 0.16


def riser(dur, top=6000, gain=0.25):
    """Swelling noise that brightens, with a rising tone under it, ending in a sharp stop."""
    n = int(dur * RATE)
    t = np.arange(n) / RATE
    noise = rng.standard_normal((n, 2))
    out = np.zeros((n, 2))
    chunks = 24
    for c in range(chunks):
        a, b = c * n // chunks, (c + 1) * n // chunks
        f = 300 * (top / 300) ** (c / (chunks - 1))
        out[a:b] = signal.sosfilt(signal.butter(2, [f * 0.6, min(f * 1.6, 18000)], 'bandpass', fs=RATE, output='sos'), noise[a:b], axis=0)
    tone = np.sin(2 * np.pi * np.cumsum(110 * 2 ** (2.5 * t / dur)) / RATE) * 0.3
    env = (t / dur) ** 2.4
    return (out + tone[:, None]) * env[:, None] * gain


def boom(gain=1.0, tail=4.0):
    """The reveal hit: a deep falling sub, a body thump and a burst of air."""
    t = np.arange(int(tail * RATE)) / RATE
    f = 32 + 60 * np.exp(-t / 0.25)
    low = np.sin(2 * np.pi * np.cumsum(f) / RATE) * np.exp(-t / 1.2)
    air = lp(rng.standard_normal(len(t)), 3000) * np.exp(-t / 0.35) * 0.35
    return (low * 0.9 + air) * gain * 0.5


def shimmer(chord, dur):
    """High, glassy chord tones an octave up for the logo."""
    t = np.arange(int(dur * RATE)) / RATE
    x = sum(np.sin(2 * np.pi * hz(m + 12) * t + i) * (0.5 + 0.5 * np.sin(2 * np.pi * (0.6 + 0.15 * i) * t)) for i, m in enumerate(chord))
    return x * np.minimum(1, t / 1.5) * np.clip((dur - t) / 2.5, 0, 1) * 0.03


# Chords in D major / B minor (MIDI note numbers).
Bm, G, D, A, Em, Fs = [47, 59, 62, 66], [43, 55, 59, 62], [50, 57, 62, 66], [45, 57, 61, 64], [40, 55, 59, 64], [42, 54, 58, 61]

# ---- Open: a lonely piano over a faint pad, one chord per name.
melody = {0: [(0, 78)], 1: [(0, 74), (1.2, 76)], 2: [(0, 69), (1.2, 78)], 3: [(0, 76), (1.2, 73)]}
for i, chord in enumerate([Bm, G, D, A]):
    at = 0.35 + i * 2.45
    place(piano(chord[0] - 12 if chord[0] > 45 else chord[0], 4.5, 0.35), at, -0.2, 0.45)
    for k, m in enumerate(chord[1:]):
        place(piano(m, 3.5, 0.28), at + 0.4 + 0.42 * k, 0.15 * (k - 1), 0.5)
    for dt, m in melody[i]:
        place(piano(m, 4, 0.5), at + dt, 0.25, 0.55)
    place(ensemble([c + 12 for c in chord[1:]], 2.6, cutoff=900, attack=1.6), at, send=0.6, gain=0.35)

# ---- Lost: the floor drops away. A drone, a heartbeat and far-away piano notes.
t0, t1 = S['lost'], S['reveal']
place(ensemble([38, 45, 50], t1 - t0 - 0.4, cutoff=500, attack=2.5, release=0.3, voices=4), t0 - 0.6, send=0.4, gain=0.9)
for i, chord in enumerate([Bm, G, Em, Fs]):
    at = t0 + i * (t1 - t0) / 4
    rel = 0.25 if i == 3 else 1.5
    place(ensemble(chord[1:], (t1 - t0) / 4 - (0.4 if i == 3 else 0), cutoff=650 + 220 * i, attack=1.4, release=rel), at, send=0.55, gain=0.6)
beat, at = 1.25, t0 + 0.5
while at < t1 - 0.6:
    place(heartbeat(), at, send=0.15, gain=0.6 + 0.4 * (at - t0) / (t1 - t0))
    at += beat
    beat = max(0.7, beat * 0.95)
for dt, m in [(1.4, 83), (4.6, 81), (7.4, 78), (9.0, 77)]:
    place(piano(m, 4, 0.32), t0 + dt, 0.4 - 0.2 * (m % 3), 0.8)
place(riser(4.2), t1 - 4.3, send=0.25)

# ---- Reveal: a beat of silence, the hit, then the strings open up into D major.
place(boom(1.0), t1, send=0.5)
place(sub(26, 3.5, 0.01), t1, gain=0.8)
place(piano(74, 5, 0.7), t1 + 0.02, 0, 0.7)
place(piano(62, 5, 0.6), t1 + 0.02, 0, 0.7)
reveal_chords = [(D, 4.05), (G, 2.05), (A, 2.0)]
at = t1
for chord, length in reveal_chords:
    place(ensemble(chord + [chord[1] + 12, chord[3] + 12], length + 0.1, cutoff=2600, attack=0.9 if at == t1 else 0.5, release=0.8, voices=3), at, send=0.5, gain=0.95)
    at += length
for k, m in enumerate([62, 66, 69, 74, 69, 66, 69, 74]):
    place(piano(m + 12, 2.5, 0.35), t1 + 1.0 + k * 0.42, 0.3 * ((k % 2) * 2 - 1), 0.6, 0.7)

# ---- The product: a warm pulse at 100 bpm that builds scene by scene.
grid_start, BEAT = S['search'], 0.6
progression = [D, A, Bm, G]
end = S['close']
bar = 0
while grid_start + bar * 4 * BEAT < end - 0.01:
    at = grid_start + bar * 4 * BEAT
    chord = progression[bar % 4]
    length = min(4 * BEAT, end - at)
    in_pocket = S['pocket'] <= at < S['value']
    full = at >= S['explore'] and not in_pocket
    lift = at >= S['value']
    # Pad all the way; brighter strings once the park opens up.
    place(ensemble(chord[1:] + [chord[1] + 12], length + 0.05, cutoff=(1100 if in_pocket else 1600 + 900 * lift), attack=0.25, release=0.35, voices=2), at, send=0.45, gain=0.55)
    if full:
        place(ensemble([chord[1] + 12, chord[2] + 12, chord[3] + 12], length + 0.05, cutoff=3200, attack=0.4, release=0.4, voices=3), at, send=0.6, gain=0.35 + 0.15 * lift)
    # Arpeggiated plucks in eighths.
    arp = [chord[1], chord[2], chord[3], chord[1] + 12, chord[3], chord[2] + 12, chord[3], chord[2]]
    for k in range(8):
        tk = at + k * BEAT / 2
        if tk >= end:
            break
        place(pluck(arp[k] + 12, 0.8, 0.4 + 0.3 * full), tk, 0.35 * ((k % 2) * 2 - 1), 0.35, 0.9 if not in_pocket else 0.6)
    for b in range(4):
        tb = at + b * BEAT
        if tb >= end:
            break
        if at >= S['walk'] and not in_pocket and (full or b % 2 == 0):
            place(kick(0.75 if full else 0.55), tb, send=0.05)
        if at >= S['walk'] and not in_pocket:
            for h in range(4 if full else 2):
                place(shaker(1.0 if h % 2 else 0.6), tb + h * BEAT / (4 if full else 2), 0.3, 0.1)
        if lift and b % 2 == 1:
            place(snap(), tb, -0.1, 0.4)
    if full or in_pocket:
        place(sub(chord[0] - 12 if chord[0] > 45 else chord[0], length, 0.03), at, gain=0.8)
    bar += 1

# The phone moment: the beat drops out, then a small swell back into the value lift.
place(riser(S['value'] - S['pocket'] - 0.2, top=4000, gain=0.14), S['pocket'] + 0.2, send=0.3)
place(boom(0.45, 2.5), S['value'], send=0.4)
# Into the future: a longer swell that leaves the last bar suspended.
place(riser(3.0, top=8000, gain=0.12), S['close'] - 3.0, send=0.3)

# ---- Close: everything falls away to the piano, and resolves on the name.
tc = S['close']
place(boom(0.5, 3.0), tc, send=0.6)
close_chords = [(Bm, 2.5), (G, 2.6), (D, TOTAL - tc - 5.1)]
at = tc
for i, (chord, length) in enumerate(close_chords):
    last = i == len(close_chords) - 1
    place(ensemble(chord[1:] + [chord[1] + 12], length, cutoff=1400 + 600 * last, attack=1.0, release=2.5 if last else 0.8, voices=3), at, send=0.6, gain=0.8)
    place(piano(chord[0] - 12 if chord[0] > 45 else chord[0], 6 if last else 4, 0.4), at, -0.2, 0.5)
    for k, m in enumerate(chord[1:]):
        place(piano(m + 12, 4.5 if last else 3, 0.3), at + 0.35 + 0.38 * k, 0.2 * (k - 1), 0.6)
    at += length
logo = tc + 2.5 + 2.6
place(piano(78, 6, 0.55), tc + 0.2, 0.2, 0.6)
place(piano(76, 5, 0.45), tc + 2.7, 0.2, 0.6)
place(piano(74, 7, 0.6), logo, 0, 0.7)
place(piano(86, 7, 0.4), logo + 0.6, 0.3, 0.8)
place(shimmer(D[1:], TOTAL - logo), logo, send=0.8)

# ---- Room: a long stereo plate built from decaying, darkening noise.
def plate(seconds=3.2, seed=11):
    g = np.random.default_rng(seed)
    n = int(seconds * RATE)
    t = np.arange(n) / RATE
    ir = g.standard_normal((n, 2)) * np.exp(-t / 0.75)[:, None]
    ir = lp(ir, 6000) * 0.6 + lp(ir, 1500) * 0.4 * np.minimum(1, t / 0.4)[:, None]
    ir[: int(0.02 * RATE)] = 0  # pre-delay
    return ir / np.sqrt(np.sum(ir ** 2) / 2)


ir = plate()
wet = hp(wet, 180)
room = np.stack([signal.fftconvolve(wet[:, c], ir[:, c])[:N] for c in (0, 1)], axis=1)
mix = dry + 0.45 * room

# Silence for a breath before the reveal hit, so it lands hard.
gap = np.ones(N)
a, b = int((S['reveal'] - 0.22) * RATE), int(S['reveal'] * RATE)
gap[a:b] = np.linspace(1, 0, b - a) ** 0.4
gap[b - int(0.06 * RATE): b] = 0
mix[: b] *= gap[:b, None]

# ---- Sidechain: dip the music under the narration.
if len(sys.argv) > 3:
    voice = np.zeros(N)
    for s in timeline['scenes']:
        v, vr = sf.read(f"{sys.argv[3]}/{s['id']}.wav")
        v = signal.resample_poly(v, RATE // 100, vr // 100) if vr != RATE else v
        i = int((s['start'] + s['voiceAt']) / FPS * RATE)
        seg = v[: N - i]
        voice[i: i + len(seg)] += seg
    env = np.abs(voice)
    # Fast attack, slow release follower, block by block (10 ms).
    hop = RATE // 100
    blocks = np.array([env[k: k + hop].max() if k < N else 0 for k in range(0, N, hop)])
    follow, level = np.zeros_like(blocks), 0.0
    for k, x in enumerate(blocks):
        level = max(x, level * 0.965)
        follow[k] = level
    follow = np.minimum(1, follow / 0.12)
    # Look ahead slightly so the dip begins as the word does.
    follow = np.concatenate([follow[3:], np.zeros(3)])
    duck = 1 - 0.62 * np.repeat(follow, hop)[:N]
    mix *= duck[:, None]

# ---- Master: gentle glue, fade in and out, peak at -1 dBFS.
t = np.arange(N) / RATE
mix *= np.minimum(1, t / 0.4)[:, None] * np.clip((TOTAL - t) / 3.5, 0, 1)[:, None]
mix = np.tanh(mix * 1.6) / 1.6
mix = mix[: int(TOTAL * RATE)]
mix *= 0.89 / np.max(np.abs(mix))
sf.write(sys.argv[2], mix.astype(np.float32), RATE)
print('score', round(TOTAL, 2), 's, rms', round(float(np.sqrt(np.mean(mix ** 2))), 3))
