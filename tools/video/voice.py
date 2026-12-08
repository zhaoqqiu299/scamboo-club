"""Record the video's voice-over with Kokoro (an open, natural-sounding text-to-speech model, Apache-2.0).

  LINES=lines.json python3 tools/video/tabletop.py en        # the lines the video speaks
  python3 tools/video/voice.py en lines.json <voice folder>  # → <voice folder>/en/NN.wav + manifest.json

Needs Python 3.10–3.12 with `torch kokoro misaki[en,zh] soundfile` (and espeak-ng, through espeakng_loader, for Spanish);
the models come from Hugging Face (hexgrad/Kokoro-82M for English and Spanish, hexgrad/Kokoro-82M-v1.1-zh for Chinese). Then render with VOICE=<voice folder>.
"""
import json, os, sys, wave
import numpy as np
from kokoro import KModel, KPipeline

LANG, LINES, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
out = os.path.join(OUT, LANG); os.makedirs(out, exist_ok=True)
SR = 24000
SAY = {}   # words the voice should say differently from how they are written
if LANG == 'en':
    pipe = KPipeline(lang_code='a', repo_id='hexgrad/Kokoro-82M'); VOICE, SPEED = 'af_heart', 0.92
elif LANG == 'es':   # Latin American Spanish (espeak-ng "es-419"), read by Kokoro's Spanish voice
    from misaki import espeak
    pipe = KPipeline(lang_code='e', repo_id='hexgrad/Kokoro-82M'); pipe.g2p = espeak.EspeakG2P(language='es-419')
    VOICE, SPEED = 'ef_dora', 0.92
    SAY = {'Scamboo': 'Scambú', 'braille': 'bráile'}   # the game's name as in English; braille as Spanish speakers say it
else:
    REPO = 'hexgrad/Kokoro-82M-v1.1-zh'
    model = KModel(repo_id=REPO).eval()
    en = KPipeline(lang_code='a', repo_id=REPO, model=False)
    def en_callable(text): return next(en(text)).phonemes   # English words inside Chinese (Scamboo)
    pipe = KPipeline(lang_code='z', repo_id=REPO, model=model, en_callable=en_callable); VOICE = 'zf_001'
    def SPEED(n):   # the model card's pacing (long sentences a little slower), a touch calmer
        return (1 if n <= 83 else 1 - (n - 83) / 500 if n < 183 else 0.8) * 1.0
man = {}
for i, text in enumerate(json.load(open(LINES))):
    said = text
    for a, b in SAY.items(): said = said.replace(a, b)
    parts = [np.asarray(a) for _, _, a in pipe(said, voice=VOICE, speed=SPEED)]
    gap = np.zeros(int(0.18 * SR))
    audio = np.concatenate([x for p in parts for x in (p, gap)][:-1])
    nz = np.nonzero(np.abs(audio) > 0.01)[0]; audio = audio[max(0, nz[0] - 600): nz[-1] + 2400]   # trim the silence around it
    f = '%02d.wav' % i
    with wave.open(os.path.join(out, f), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(audio, -1, 1) * 32767).astype(np.int16).tobytes())
    man[text] = {'file': f, 'dur': round(len(audio) / SR, 3)}
    print(LANG, f, man[text]['dur'], text[:60], flush=True)
json.dump(man, open(os.path.join(out, 'manifest.json'), 'w'), ensure_ascii=False, indent=1)
print('total voice', round(sum(v['dur'] for v in man.values()), 1), 's')
