# Soft ambient pad: slow-attack chords with gentle detune and a simple feedback-delay reverb.
import numpy as np, soundfile as sf, sys
rate, total = 44100, float(sys.argv[2])
n = int(rate * total)
t = np.arange(n) / rate
def hz(m): return 440 * 2 ** ((m - 69) / 12)
# Dmaj9 – Bm7 – Gmaj7 – A(add9), voiced low and warm
chords = [[50, 57, 62, 66, 69, 76], [47, 54, 59, 62, 66, 73], [43, 50, 55, 59, 62, 69], [45, 52, 57, 61, 64, 71]]
bar = 7.5
out = np.zeros((n, 2))
for i in range(int(total / bar) + 2):
    chord = chords[i % len(chords)]
    start = i * bar - 1.5
    s0, s1 = max(0, int(start * rate)), min(n, int((start + bar + 3.0) * rate))
    if s1 <= s0: continue
    tt = t[s0:s1] - start
    env = np.clip(tt / 2.5, 0, 1) * np.clip((bar + 3.0 - tt) / 3.0, 0, 1)
    env = env ** 1.5
    for j, m in enumerate(chord):
        f = hz(m)
        amp = 0.11 / (1 + j * 0.35)
        for side, det in ((0, -0.18), (1, 0.18)):
            wave = np.sin(2 * np.pi * (f + det) * tt + j) + 0.18 * np.sin(2 * np.pi * 2 * (f + det) * tt)
            out[s0:s1, side] += amp * env * wave * (1 + 0.15 * np.sin(2 * np.pi * 0.12 * tt + j))
# Feedback delay reverb
for delay, gain in ((0.297, 0.35), (0.411, 0.28), (0.533, 0.22)):
    d = int(delay * rate)
    for side in (0, 1):
        buf = out[:, side].copy()
        for k in range(1, 5):
            shift = d * k + side * 37
            if shift < n: out[shift:, side] += buf[:n - shift] * gain ** k
# Gentle low-pass (one-pole) and master fade
alpha = 0.18
for side in (0, 1):
    y = np.empty(n); acc = 0.0; x = out[:, side]
    for idx in range(n):
        acc += alpha * (x[idx] - acc); y[idx] = acc
    out[:, side] = y
fade = np.minimum(1, np.minimum(t / 3.0, (total - t) / 4.0))
out *= fade[:, None]
out /= np.max(np.abs(out)) / 0.8
sf.write(sys.argv[1], out.astype(np.float32), rate, subtype='PCM_16')
print('ok', total)
