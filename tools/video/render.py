"""Render the Scamboo Club onboarding video from real screenshots.

python3 render.py en|zh  ->  out/scamboo-onboarding-<lang>.mp4 (+ .srt, .vtt, poster)
"""
import json, math, os, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

LANG = sys.argv[1] if len(sys.argv) > 1 else 'en'
HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.environ.get('SITE', os.path.join(HERE, '..', '..'))   # the site's folder (for the regulars' portraits)
SHOTS = os.path.join(HERE, 'shots', LANG)
OUT = os.path.join(HERE, 'out', LANG); os.makedirs(OUT, exist_ok=True)
W, H, FPS = 1920, 1080, 30
RECTS = json.load(open(os.path.join(SHOTS, 'rects.json')))
F = os.path.join(HERE, 'fonts')
CJK = '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'
def font(kind, size):
    if LANG == 'zh': return ImageFont.truetype(CJK, size)
    return ImageFont.truetype(os.path.join(F, {'display': 'bricolage-grotesque-latin-800-normal.ttf', 'bold': 'atkinson-hyperlegible-next-latin-700-normal.ttf', 'body': 'atkinson-hyperlegible-next-latin-400-normal.ttf'}[kind]), size)

PINK, CYAN, GOLD, NIGHT = (255, 62, 165), (52, 231, 255), (255, 207, 58), (11, 7, 20)

# ---------------------------------------------------------------- the script
T = {
 'en': {
  'kicker': 'HOW TO PLAY', 'title': 'Scamboo Club', 'sub': 'Your guide in under two minutes',
  'end1': 'Your turn!', 'end2': 'scamboo.rachelzhao.com', 'end3': 'Think like a scammer. Learn to defend.',
  'steps': ['Come in', 'Look around', 'Meet the victims', 'Learn the defenses', 'Answer a scam call', 'Make it comfortable',
            'Take a seat', 'Collect chips', 'Scam a victim', 'Block a scam', 'Win, then play at home'],
  'cap': {
   'enter': 'Press “Enter the club”. You can also come in without sound, or use the simple version.',
   'room': 'Drag to look around. Click anything that glows, or use the menu on the left.',
   'board': 'Tap a photo on the evidence board to take it down.',
   'boardClose': 'Each victim falls for certain tricks. Learn their weak spots.',
   'shieldClose': 'Each Defense Card is a real-life habit that stops one trick.',
   'call': 'Pick up the ringing phone and watch which tricks light up.',
   'settings': 'Tap Aa for bigger text, high contrast, easy fonts and a reading voice.',
   'seat': 'Press “Play now”, choose who plays with you, and sit down.',
   'intro': 'Three steps: collect chips, scam a victim, block a scam.',
   'turn': 'Tap 3 different chips, or one chip twice, then press “Take chips”.',
   'taken': 'The regulars think out loud, so you can see how a scammer plans.',
   'ready': 'A glowing victim is ready to be scammed. Tap it.',
   'plan': 'Read your pitch out loud, then press “Pitch it!”.',
   'defense': 'If your Defense Card stops the trick, block it!',
   'outcome': 'Then see the real scam behind it, and what to do.',
   'over': 'First to 6 points wins. Download the free Print & Play kit to play at home.'}},
 'zh': {
  'kicker': '怎么玩', 'title': 'Scamboo 俱乐部', 'sub': '两分钟上手指南',
  'end1': '轮到你了！', 'end2': 'scamboo.rachelzhao.com', 'end3': '像骗子一样思考，学会保护自己。',
  'steps': ['进门', '四处看看', '认识受害者', '学习防御', '接一通诈骗电话', '调到舒服', '坐下来', '收集筹码', '诈骗受害者', '挡住骗局', '赢了，再回家玩'],
  'cap': {
   'enter': '按「进入俱乐部」。也可以静音进入，或者使用简易版（无3D）。',
   'room': '拖动画面四处看看。点任何发光的东西，或者用左边的菜单。',
   'board': '点线索板上的照片，把它取下来。',
   'boardClose': '每位受害者都会被某些骗术骗到。看看他们的弱点。',
   'shieldClose': '每张防御牌都是一个现实中的好习惯，能挡住一种骗术。',
   'call': '接起响铃的电话，看看哪些骗术会亮起来。',
   'settings': '点 Aa：放大字体、高对比度、易读字体和朗读声音。',
   'seat': '按「马上开玩」，选好和你一起玩的人，坐下来。',
   'intro': '三步：收集筹码、诈骗受害者、挡住骗局。',
   'turn': '点 3 枚不同的筹码，或把一种点两次，再按「拿走筹码」。',
   'taken': '常客们会把想法说出来，让你看清骗子怎么计划。',
   'ready': '受害者卡片发光，说明可以骗了。点它。',
   'plan': '大声念出台词，再按「开骗！」。',
   'defense': '如果你的防御牌能挡住这种骗术，就挡住它！',
   'outcome': '然后看看它对应的真实骗局，以及该怎么做。',
   'over': '先拿到 6 分的人获胜。下载免费打印版，回家和家人一起玩。'}}
}[LANG]

# scene: shot, seconds, step index, highlight rect names, cursor target, zoom (rect name or None), zoom amount
SCENES = [
 dict(kind='title', dur=4.2),
 dict(shot='enter', dur=6.2, step=0, hi=['go'], cur='go', zoom=None),
 dict(shot='room', dur=6.2, step=1, hi=['menu'], cur=None, zoom=None, drift=True),
 dict(shot='board', dur=4.8, step=2, hi=['photo'], cur='photo', zoom='photo', z=1.35),
 dict(shot='boardClose', dur=5.6, step=2, hi=['card'], cur=None, zoom=None),
 dict(shot='shieldClose', dur=5.6, step=3, hi=['photo', 'card'], cur=None, zoom=None),
 dict(shot='call', dur=6.2, step=4, hi=['screen'], cur='next', zoom='screen', z=1.5),
 dict(shot='settings', dur=5.8, step=5, hi=['voice'], cur=None, zoom='modal', z=1.12),
 dict(shot='seat', dur=5.8, step=6, hi=['regs', 'sit'], cur='sit', zoom='regs', z=1.55),
 dict(shot='intro', dur=6.2, step=6, hi=['steps'], cur='go', zoom='box', z=1.2),
 dict(shot='turn', dur=6.6, step=7, hi=['chip0', 'chip1', 'chip2', 'take'], cur='take', zoom='coach', z=1.15),
 dict(shot='taken', dur=5.6, step=7, hi=['coach'], cur=None, zoom=None),
 dict(shot='ready', dur=4.2, step=8, hi=['victim'], cur='victim', zoom='victim', z=1.45),
 dict(shot='plan', dur=5.6, step=8, hi=['say', 'pitch'], cur='pitch', zoom='plan', z=1.25),
 dict(shot='defense', dur=6.2, step=9, hi=['card', 'block'], cur='block', zoom='modal', z=1.2),
 dict(shot='outcome', dur=5.6, step=9, hi=['stamp', 'real'], cur=None, zoom='modal', z=1.1),
 dict(shot='over', dur=6.4, step=10, hi=['print'], cur='download', zoom='print', z=1.2),
 dict(kind='end', dur=4.8),
]
FADE = 0.4

# ---------------------------------------------------------------- helpers
imgs = {}
def shot(name):
    if name not in imgs: imgs[name] = Image.open(os.path.join(SHOTS, name + '.png')).convert('RGB')
    return imgs[name]
def ease(k): k = max(0.0, min(1.0, k)); return k * k * (3 - 2 * k)
def lerp(a, b, k): return a + (b - a) * k
def crop_for(r, z):
    """a 16:9 crop centred on rect r that zooms in by z (clamped to the image)"""
    cw = W / z; ch = cw * 9 / 16
    cx, cy = r['x'] + r['w'] / 2, r['y'] + r['h'] / 2
    x = min(max(0, cx - cw / 2), W - cw); y = min(max(0, cy - ch / 2), H - ch)
    return (x, y, cw, ch)
FULL = (0, 0, W, H)
def to_frame(r, crop):
    x, y, cw, ch = crop; s = W / cw
    return ((r['x'] - x) * s, (r['y'] - y) * s, r['w'] * s, r['h'] * s)

def wrap(draw, text, fnt, maxw):
    words = list(text) if LANG == 'zh' else text.split(' ')
    lines, cur = [], ''
    for wd in words:
        nxt = cur + ('' if LANG == 'zh' or not cur else ' ') + wd
        if LANG == 'zh' and wd in '，。！？、；：」）》”' and cur: cur = nxt; continue   # punctuation never starts a line
        if draw.textlength(nxt, font=fnt) > maxw and cur: lines.append(cur); cur = wd
        else: cur = nxt
    if cur: lines.append(cur)
    return lines

F_CAP = font('bold', 50 if LANG == 'en' else 52)
F_STEP = font('display', 44 if LANG == 'en' else 42)
F_NUM = font('display', 40)
F_BIG = font('display', 150 if LANG == 'en' else 128)
F_KICK = font('bold', 34)
F_SUB = font('body', 44)

def glow_text(img, xy, text, fnt, fill, glow, blur=14, anchor='mm'):
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
    d.text(xy, text, font=fnt, fill=glow + (255,), anchor=anchor)
    layer = layer.filter(ImageFilter.GaussianBlur(blur))
    img.alpha_composite(layer); img.alpha_composite(layer)
    ImageDraw.Draw(img).text(xy, text, font=fnt, fill=fill, anchor=anchor)

_bg = {}
def card_bg():
    if 'bg' not in _bg:
        base = shot('room').resize((W // 4, H // 4)).filter(ImageFilter.GaussianBlur(5)).resize((W, H), Image.BICUBIC).convert('RGBA')
        base.alpha_composite(Image.new('RGBA', (W, H), (12, 6, 24, 205))); _bg['bg'] = base
    return _bg['bg'].copy()
GRAD = Image.new('RGBA', (W, 300), (0, 0, 0, 0))
_gd = ImageDraw.Draw(GRAD)
for _i in range(300): _gd.line((0, _i, W, _i), fill=(6, 3, 12, int(200 * (_i / 300) ** 1.4)))
GRAD_TOP = GRAD.transpose(Image.FLIP_TOP_BOTTOM)
def soft(im, r):   # blur at half size: same look, four times faster
    return im.resize((im.width // 2, im.height // 2)).filter(ImageFilter.GaussianBlur(r / 2)).resize(im.size, Image.BILINEAR)

def title_frame(t, dur):
    img = card_bg(); a = ease(t / 0.8)
    glow_text(img, (W / 2, 330), T['kicker'], F_KICK, (255, 134, 200), PINK, 8)
    glow_text(img, (W / 2, 480), T['title'], F_BIG, (255, 233, 246), PINK, 22)
    ImageDraw.Draw(img).text((W / 2, 640), T['sub'], font=F_SUB, fill=(220, 232, 255), anchor='mm')
    faces = ['yahooze', 'scamboo', 'sagi-sushi', 'officer-whang', 'confidence-man', 'perfect-lover-alex']
    cols = [(242, 193, 78), (240, 135, 79), (76, 195, 184), (122, 167, 236), (224, 122, 106), (239, 143, 176)]
    for i, (f, c) in enumerate(zip(faces, cols)):
        k = ease((t - 0.3 - i * 0.12) / 0.5)
        if k <= 0: continue
        art = Image.open(os.path.join(SITE, 'assets', 'img', 'scammers', f + '.webp')).convert('RGBA').resize((120, 120), Image.LANCZOS)
        av = Image.new('RGBA', (120, 120), (38, 50, 72, 255)); av.alpha_composite(art); av = av.convert('RGB')
        m = Image.new('L', (120, 120), 0); ImageDraw.Draw(m).ellipse((0, 0, 119, 119), fill=int(255 * k))
        x = int(W / 2 - 3 * 150 + i * 150 + 15); y = int(760 + (1 - k) * 30)
        img.paste(av, (x, y), m)
        ImageDraw.Draw(img).ellipse((x - 4, y - 4, x + 124, y + 124), outline=c + (int(255 * k),), width=6)
    return img.convert('RGB'), a

def end_frame(t, dur):
    img = card_bg()
    glow_text(img, (W / 2, 380), T['end1'], F_BIG, (255, 233, 246), PINK, 22)
    glow_text(img, (W / 2, 560), T['end2'], font('display', 84) if LANG == 'en' else ImageFont.truetype(CJK, 84), (255, 236, 160), GOLD, 14)
    ImageDraw.Draw(img).text((W / 2, 690), T['end3'], font=F_SUB, fill=(220, 232, 255), anchor='mm')
    return img.convert('RGB'), 1

cache = {}
def base_for(name, crop):
    key = (name, tuple(round(v) for v in crop))
    if key in cache: return cache[key]
    x, y, cw, ch = crop
    im = shot(name).resize((W, H), Image.BICUBIC, box=(x, y, x + cw, y + ch))
    if len(cache) > 6: cache.clear()
    cache[key] = im
    return im

CURSOR = [(0, 0), (0, 44), (11, 33), (20, 52), (28, 48), (19, 30), (34, 30)]
def scene_frame(sc, t):
    dur = sc['dur']; R = RECTS[sc['shot']]
    # camera: ease from the full shot into the zoom target (or a slow drift)
    if sc.get('zoom') and R.get(sc['zoom']):
        c1 = crop_for(R[sc['zoom']], sc.get('z', 1.2)); k = ease((t - 0.2) / (dur * 0.55))
        crop = tuple(lerp(a, b, k) for a, b in zip(FULL, c1))
    elif sc.get('drift'):
        k = t / dur; crop = (lerp(0, 60, k), lerp(0, 34, k), W - lerp(0, 120, k), H - lerp(0, 68, k))
    else:
        k = t / dur; z = 1 + 0.035 * k; cw, ch = W / z, H / z; crop = ((W - cw) / 2, (H - ch) / 2, cw, ch)
    img = base_for(sc['shot'], crop).convert('RGBA')
    rects = [to_frame(R[n], crop) for n in sc['hi'] if R.get(n)]
    # spotlight: dim everything except what to look at
    sa = ease((t - 0.5) / 0.5)
    if rects and sa > 0:
        m = Image.new('L', (W, H), int(150 * sa)); dm = ImageDraw.Draw(m)
        for (x, y, w, h) in rects: dm.rounded_rectangle((x - 12, y - 12, x + w + 12, y + h + 12), 18, fill=0)
        m = soft(m, 10)
        dark = Image.new('RGBA', (W, H), (8, 4, 16, 255)); dark.putalpha(m); img.alpha_composite(dark)
        ring = Image.new('RGBA', (W, H), (0, 0, 0, 0)); dr = ImageDraw.Draw(ring)
        pulse = 0.65 + 0.35 * math.sin(t * 5)
        for (x, y, w, h) in rects:
            dr.rounded_rectangle((x - 12, y - 12, x + w + 12, y + h + 12), 18, outline=GOLD + (int(255 * sa * pulse),), width=6)
        glow = soft(ring, 9); img.alpha_composite(glow); img.alpha_composite(ring)
    d = ImageDraw.Draw(img)
    # cursor: glide to the target, then click
    clicks = []
    if sc.get('cur') and R.get(sc['cur']):
        tx, ty, tw, th = to_frame(R[sc['cur']], crop); tx, ty = tx + tw / 2, ty + th / 2
        k = ease((t - dur * 0.28) / (dur * 0.3)); sx, sy = W * 0.86, H * 0.9
        cx, cy = lerp(sx, tx, k), lerp(sy, ty, k)
        ct = dur * 0.62
        if t >= ct:
            r = (t - ct) * 260; al = max(0, 1 - (t - ct) / 0.6)
            if al > 0: d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=GOLD + (int(255 * al),), width=5)
        if t > dur * 0.2:
            pts = [(cx + px, cy + py) for px, py in CURSOR]
            d.polygon(pts, fill=(255, 255, 255, 255), outline=(20, 12, 30, 255), width=3)
    # step badge
    if sc.get('step') is not None:
        a = ease((t - 0.15) / 0.4); n = sc['step'] + 1; label = T['steps'][sc['step']]
        tw = d.textlength(label, font=F_STEP); x0, y0 = 40, 34
        d.rounded_rectangle((x0, y0, x0 + 110 + tw + 34, y0 + 92), 46, fill=(14, 8, 28, int(225 * a)), outline=PINK + (int(255 * a),), width=3)
        d.ellipse((x0 + 14, y0 + 12, x0 + 82, y0 + 80), fill=GOLD + (int(255 * a),))
        d.text((x0 + 48, y0 + 47), str(n), font=F_NUM, fill=(23, 17, 31, int(255 * a)), anchor='mm')
        d.text((x0 + 104, y0 + 47), label, font=F_STEP, fill=(255, 255, 255, int(255 * a)), anchor='lm')
    # caption
    cap = T['cap'][sc['shot']]
    a = ease((t - 0.2) / 0.4) * (1 - ease((t - (dur - 0.3)) / 0.3))
    lines = wrap(d, cap, F_CAP, 1500)
    lh = 70; box_h = 54 + lh * len(lines)
    targets = [to_frame(R[n], crop) for n in sc['hi'] + ([sc['cur']] if sc.get('cur') else []) if R.get(n)]
    low = any(y + h > H - 80 - box_h for (x, y, w, h) in targets)
    if low:
        img.alpha_composite(GRAD_TOP, (0, 0)); by = 150
    else:
        img.alpha_composite(GRAD, (0, H - 300)); by = H - 60 - box_h
    d.rounded_rectangle((W / 2 - 820, by, W / 2 + 820, by + box_h), 28, fill=(14, 8, 28, int(222 * a)), outline=(255, 255, 255, int(60 * a)), width=2)
    for i, ln in enumerate(lines):
        d.text((W / 2, by + 27 + lh * i + lh / 2), ln, font=F_CAP, fill=(255, 255, 255, int(255 * a)), anchor='mm')
    return img.convert('RGB'), clicks

# ---------------------------------------------------------------- timeline + render
starts, t0 = [], 0.0
for sc in SCENES: starts.append(t0); t0 += sc['dur'] - FADE
TOTAL = t0 + FADE
def render_scene(i, t):
    sc = SCENES[i]
    if sc.get('kind') == 'title': return title_frame(t, sc['dur'])[0]
    if sc.get('kind') == 'end': return end_frame(t, sc['dur'])[0]
    return scene_frame(sc, t)[0]

def music(path, seconds):
    sr = 44100; n = int(sr * seconds); t = np.arange(n) / sr
    out = np.zeros(n)
    bpm = 84; beat = 60 / bpm; bar = beat * 4
    chords = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 64]]   # Am7 Fmaj7 Cmaj7 G6
    hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    for b in range(int(seconds / (bar * 2)) + 1):
        ch = chords[b % 4]; s0 = b * bar * 2; L = bar * 2
        i0, i1 = int(s0 * sr), min(n, int((s0 + L + 0.6) * sr))
        if i0 >= n: break
        tt = t[i0:i1] - s0
        env = np.minimum(1, tt / 0.9) * np.exp(-np.maximum(0, tt - L) * 3)
        for m in ch:
            f = hz(m)
            out[i0:i1] += 0.05 * env * (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * f * 2 * tt + 0.3)) * (0.9 + 0.1 * np.sin(2 * np.pi * 0.25 * tt))
        out[i0:i1] += 0.06 * env * np.sin(2 * np.pi * hz(ch[0] - 12) * tt)
        # a soft plucked arpeggio
        for k in range(8):
            s = s0 + k * beat
            j0, j1 = int(s * sr), min(n, int((s + 0.9) * sr))
            if j0 >= n: break
            tp = t[j0:j1] - s; f = hz(ch[k % 4] + 12)
            out[j0:j1] += 0.035 * np.exp(-tp * 5) * np.sin(2 * np.pi * f * tp)
        # gentle kick and shaker
        for k in range(8):
            s = s0 + k * beat; j0, j1 = int(s * sr), min(n, int((s + 0.25) * sr))
            if j0 >= n: break
            tp = t[j0:j1] - s
            if k % 2 == 0: out[j0:j1] += 0.09 * np.exp(-tp * 18) * np.sin(2 * np.pi * (55 + 60 * np.exp(-tp * 30)) * tp)
            sh0 = int((s + beat / 2) * sr); sh1 = min(n, sh0 + int(0.05 * sr))
            if sh0 < n: out[sh0:sh1] += 0.012 * np.random.randn(sh1 - sh0) * np.exp(-np.arange(sh1 - sh0) / sr * 60)
    # click sounds when the cursor clicks
    for i, sc in enumerate(SCENES):
        if sc.get('cur'):
            s = starts[i] + sc['dur'] * 0.62; j0 = int(s * sr); j1 = min(n, j0 + int(0.06 * sr))
            if j0 < n: tp = np.arange(j1 - j0) / sr; out[j0:j1] += 0.25 * np.exp(-tp * 90) * np.sin(2 * np.pi * 1800 * tp)
    fade = np.minimum(1, t / 1.5) * np.minimum(1, (seconds - t) / 3)
    out = np.tanh(out * fade * 1.6) * 0.5
    st = np.stack([out, out * 0.97], axis=1)
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((st * 32767).astype(np.int16).tobytes())

def ts(sec, sep=','):
    ms = int(round(sec * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return '%02d:%02d:%02d%s%03d' % (h, m, s, sep, ms)

def subtitles():
    DOT, COLON = ('。', '：') if LANG == 'zh' else ('. ', ': ')
    srt, vtt = [], ['WEBVTT', '']
    k = 1
    for i, sc in enumerate(SCENES):
        if sc.get('kind'):
            text = (T['kicker'] + ' · ' + T['title'] + DOT + T['sub']) if sc['kind'] == 'title' else (T['end1'] + ' ' + T['end2'] + DOT + T['end3'])
        else:
            text = T['steps'][sc['step']] + COLON + T['cap'][sc['shot']] if (i == 0 or SCENES[i - 1].get('step') != sc['step']) else T['cap'][sc['shot']]
        a, b = starts[i] + 0.2, starts[i] + sc['dur'] - FADE
        srt += [str(k), ts(a) + ' --> ' + ts(b), text, '']; vtt += [ts(a, '.') + ' --> ' + ts(b, '.'), text, '']; k += 1
    base = os.path.join(OUT, 'scamboo-onboarding-' + LANG)
    open(base + '.srt', 'w').write('\n'.join(srt)); open(base + '.vtt', 'w').write('\n'.join(vtt))

def main():
    wav = os.path.join(OUT, 'music.wav'); music(wav, TOTAL)
    mp4 = os.path.join(OUT, 'scamboo-onboarding-' + LANG + '.mp4')
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '%dx%d' % (W, H), '-r', str(FPS), '-i', '-',
                           '-i', wav, '-c:v', 'libx264', '-preset', 'medium', '-crf', '22', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k',
                           '-shortest', '-movflags', '+faststart', mp4], stdin=subprocess.PIPE)
    frames = int(TOTAL * FPS)
    for f in range(frames):
        tm = f / FPS
        live = [i for i in range(len(SCENES)) if starts[i] <= tm < starts[i] + SCENES[i]['dur']]
        i = live[-1]; img = render_scene(i, tm - starts[i])
        if len(live) > 1:   # crossfade from the previous scene
            j = live[0]; k = (tm - starts[i]) / FADE
            img = Image.blend(render_scene(j, tm - starts[j]), img, ease(k))
        if f == int(1.8 * FPS) and SCENES[0].get('kind') == 'title': img.save(os.path.join(OUT, 'scamboo-onboarding-' + LANG + '-poster.jpg'), quality=88)
        ff.stdin.write(img.tobytes())
        if f % 300 == 0: print(LANG, 'frame', f, '/', frames, flush=True)
    ff.stdin.close(); ff.wait()
    subtitles()
    print('done', mp4, '%.1f s' % TOTAL)

if __name__ == '__main__':
    main()
