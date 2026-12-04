import json, sys, soundfile as sf, numpy as np
from kokoro_onnx import Kokoro
M = __import__('os').environ.get('KOKORO_MODELS', 'models/')
k = Kokoro(M + 'kokoro.onnx', M + 'voices.bin')
script = json.load(open(sys.argv[1]))
out = sys.argv[2]
durations = {}
for line in script:
    samples, rate = k.create(line['text'], voice=line['voice'], speed=0.98, lang='en-us')
    # Trim leading/trailing silence, then add short natural padding.
    idx = np.where(np.abs(samples) > 0.01)[0]
    samples = samples[max(0, idx[0] - int(0.05 * rate)): idx[-1] + int(0.15 * rate)]
    sf.write(f"{out}/{line['id']}.wav", samples, rate)
    durations[line['id']] = round(len(samples) / rate, 3)
    print(line['id'], durations[line['id']], flush=True)
json.dump(durations, open("durations.json", 'w'), indent=1)
print('total', round(sum(durations.values()), 1))
