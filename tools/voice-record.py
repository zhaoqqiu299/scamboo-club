"""Record the site's voices with Kokoro (an open, natural-sounding text-to-speech model, Apache-2.0).

  node tools/voice-lines.js > lines.json
  python3 tools/voice-record.py lines.json en          # → assets/voice/en/<who>/<hash>.mp3 (and zh, es)
  python3 tools/voice-record.py lines.json index       # → assets/voice/index.json, the list the site plays from

Lines already recorded are skipped, so a run can be stopped and started again; a line whose text changed gets a new
file (its name is a hash of the text) and `index` drops the files no line uses any more.

Each regular has a voice that fits who they are (CAST below). Kokoro has 3 Spanish voices, so some Spanish regulars
are a blend of a Spanish voice and an English one (still reading Spanish sounds). The narrator is the voice of the
onboarding video. Needs the same Python as tools/video/voice.py, and ffmpeg with libmp3lame.
"""
import json, os, subprocess, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'assets', 'voice')
SR = 24000

# who: (voice, speed). "a+b" is a half-and-half blend, "a*0.6+b*0.4" a weighted one.
CAST = {
    'en': {
        'narrator':           ('af_heart', 0.92),    # the onboarding video's voice
        'officer-whang':      ('am_michael', 0.9),   # the panda in uniform: low, slow, official
        'yahooze':            ('am_puck', 1.06),     # the eagle with the gold chain: a loud, quick prize-show host
        'scamboo':            ('af_sarah', 1.08),    # the elephant with the phone: bright, fast, everything is a deal
        'sagi-sushi':         ('af_nicole', 1.04),   # the crane in shades: hushed, close to the ear, secretive
        'confidence-man':     ('bm_george', 0.94),   # the bear in a suit: polished, calm, "trust me"
        'perfect-lover-alex': ('af_bella', 0.95),    # the bunny with the heart: warm and sweet
    },
    'es': {
        'narrator':           ('ef_dora', 0.92),
        'officer-whang':      ('em_alex+am_michael', 0.9),
        'yahooze':            ('em_alex+em_santa', 1.1),
        'scamboo':            ('ef_dora+bf_emma', 1.07),
        'sagi-sushi':         ('ef_dora+af_nicole', 1.04),
        'confidence-man':     ('em_santa+bm_george', 0.95),
        'perfect-lover-alex': ('ef_dora+af_bella', 0.96),
    },
    'zh': {   # Kokoro's Chinese voices have numbers, not names; picked by pitch, pace and how clearly they are understood
        'narrator':           ('zf_001', 1.0),
        'officer-whang':      ('zm_098', 1.0),    # the lowest voice, slow and stern
        'yahooze':            ('zm_016', 1.1),    # bright and quick
        'scamboo':            ('zf_017', 1.08),   # the highest, bubbly
        'sagi-sushi':         ('zf_022', 1.0),    # low, unhurried, hushed
        'confidence-man':     ('zm_057', 1.0),    # calm, mid-low, reassuring
        'perfect-lover-alex': ('zf_076', 0.97),   # soft and sweet
    },
}
SAY = {'es': {'Scamboo': 'Scambú', 'Yahooze': 'Yajús'}}   # words the voice should say differently from how they are written


def pipeline(lang):
    from kokoro import KModel, KPipeline
    if lang == 'en': return KPipeline(lang_code='a', repo_id='hexgrad/Kokoro-82M')
    if lang == 'es':   # Latin American Spanish (espeak-ng "es-419")
        from misaki import espeak
        p = KPipeline(lang_code='e', repo_id='hexgrad/Kokoro-82M'); p.g2p = espeak.EspeakG2P(language='es-419'); return p
    repo = 'hexgrad/Kokoro-82M-v1.1-zh'; model = KModel(repo_id=repo).eval()
    en = KPipeline(lang_code='a', repo_id=repo, model=False)
    return KPipeline(lang_code='z', repo_id=repo, model=model, en_callable=lambda t: next(en(t)).phonemes)


def blend(pipe, spec):
    parts = []
    for p in spec.split('+'):
        n, w = (p.split('*') + ['1'])[:2]; parts.append((pipe.load_single_voice(n), float(w)))
    tot = sum(w for _, w in parts); return sum(v * (w / tot) for v, w in parts)


def record(lines, lang):
    import numpy as np
    pipe, voices = pipeline(lang), {}
    todo = [x for x in lines if x['lang'] == lang and not os.path.exists(os.path.join(OUT, x['file']))]
    print(lang, len(todo), 'to record', flush=True)
    for i, x in enumerate(todo):
        spec, speed = CAST[lang][x['who']]
        if spec not in voices: voices[spec] = blend(pipe, spec)
        said = x['text']
        for a, b in SAY.get(lang, {}).items(): said = said.replace(a, b)
        if lang == 'zh':   # the model card's pacing: long sentences a little slower
            sp = lambda n, s=speed: s * (1 if n <= 83 else 1 - (n - 83) / 500 if n < 183 else 0.8)
        else: sp = speed
        parts = [np.asarray(a) for _, _, a in pipe(said, voice=voices[spec], speed=sp)]
        gap = np.zeros(int(0.16 * SR), dtype=np.float32)
        audio = np.concatenate([y for p in parts for y in (p, gap)][:-1]).astype(np.float32)
        nz = np.nonzero(np.abs(audio) > 0.01)[0]; audio = audio[max(0, nz[0] - 480): nz[-1] + 2400]
        f = os.path.join(OUT, x['file']); os.makedirs(os.path.dirname(f), exist_ok=True)
        pcm = (np.clip(audio * 0.95, -1, 1) * 32767).astype(np.int16).tobytes()
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-',
                        '-codec:a', 'libmp3lame', '-b:a', '40k', '-id3v2_version', '0', '-write_xing', '1', f + '.tmp.mp3'], input=pcm, check=True)
        os.replace(f + '.tmp.mp3', f)
        print(lang, i + 1, '/', len(todo), x['who'], round(len(audio) / SR, 1), 's', x['text'][:50], flush=True)


def seconds(f):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True, check=True)
    return round(float(r.stdout.strip()), 2)


def index(lines):
    """assets/voice/index.json: {"en/yahooze": {"<hash>": <seconds>, ...}, ...} for every line that is recorded."""
    used, idx = set(), {}
    old = {}
    try: old = json.load(open(os.path.join(OUT, 'index.json')))
    except (OSError, ValueError): pass
    for x in lines:
        f = os.path.join(OUT, x['file'])
        if not os.path.exists(f): continue
        k, h = x['lang'] + '/' + x['who'], os.path.basename(x['file'])[:-4]
        used.add(x['file']); idx.setdefault(k, {})[h] = old.get(k, {}).get(h) or seconds(f)
    for d, _, fs in os.walk(OUT):
        for f in fs:
            rel = os.path.relpath(os.path.join(d, f), OUT).replace(os.sep, '/')
            if f.endswith('.mp3') and not f.endswith('.tmp.mp3') and rel not in used: os.remove(os.path.join(d, f)); print('removed', rel)
    idx = {k: dict(sorted(v.items())) for k, v in sorted(idx.items())}
    json.dump(idx, open(os.path.join(OUT, 'index.json'), 'w'), separators=(',', ':'))
    print('index:', sum(len(v) for v in idx.values()), 'lines of', len(lines))


if __name__ == '__main__':
    lines = json.load(open(sys.argv[1]))
    if sys.argv[2] == 'index': index(lines)
    else: record(lines, sys.argv[2])
