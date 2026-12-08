"""Scamboo! — the onboarding video for the tabletop game (English, Chinese or Spanish).

  python3 tools/video/tabletop.py en|zh|es

Everything on screen is a real part of the game: the 3D-printed board (its top view), the 3D-printed chips
(rendered top-down from chip3d.js), the printed cards (cropped from the print PDFs) and the renders of the
printed set, and the Player Mat and its point tracker (their renders). The video goes chapter by chapter, each
one opening on a title card of its own: what's in the box, set up, the goal, your turn, attempting a scam, the key
rules and how to win. On the table, seen from above, the camera moves between the board, the players' mats and the
cards while the rules are acted out. Captions are part of the picture; a .vtt/.srt file with the same text is written too.

Inputs (see tools/video/README.md): ASSETS=<folder with cards/, chips/, board/board-top-view.png, renders/>,
FONTS=<folder with the .ttf fonts>, SITE=<site folder> (for the regulars' portraits).
"""
import json, math, os, random, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

LANG = sys.argv[1] if len(sys.argv) > 1 else 'en'
HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.environ['ASSETS']
FONTS = os.environ.get('FONTS', os.path.join(HERE, 'fonts'))
SITE = os.environ.get('SITE', os.path.join(HERE, '..', '..'))
OUT = os.path.join(os.environ.get('OUTDIR', os.path.join(HERE, 'out')), LANG); os.makedirs(OUT, exist_ok=True)
W, H, FPS = 1920, 1080, 30
FADE = 0.45
VOICE_DIR = os.environ.get('VOICE')                # the voice-over lines made by voice.py (VOICE/<lang>/manifest.json)
VOICE = json.load(open(os.path.join(VOICE_DIR, LANG, 'manifest.json'))) if VOICE_DIR and os.path.exists(os.path.join(VOICE_DIR, LANG, 'manifest.json')) else {}
VOICE_AT, VOICE_TAIL = 0.5, 1.4                  # the line starts this long into its scene, and the scene holds this long after it
random.seed(7)

NAVY, CREAM, GOLD, INK, RED, TABLE = (38, 50, 72), (245, 239, 230), (224, 179, 65), (29, 34, 48), (214, 69, 52), (198, 195, 191)
CJK = '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'
def font(kind, size):
    if LANG == 'zh': return ImageFont.truetype(CJK, size)
    return ImageFont.truetype(os.path.join(FONTS, {'display': 'bricolage-grotesque-latin-800-normal.ttf', 'bold': 'atkinson-hyperlegible-next-latin-700-normal.ttf',
                                                   'body': 'atkinson-hyperlegible-next-latin-400-normal.ttf'}[kind]), size)
def latin(kind, size):
    return ImageFont.truetype(os.path.join(FONTS, {'display': 'bricolage-grotesque-latin-800-normal.ttf', 'bold': 'atkinson-hyperlegible-next-latin-700-normal.ttf'}[kind]), size)

# ------------------------------------------------------------------ the words
EN, ZH = 'en', 'zh'
def tr(en, zh, es): return zh if LANG == 'zh' else es if LANG == 'es' else en
T = {
 'title': 'Scamboo!', 'tag': tr('Think like a scammer. Learn to defend.', '像骗子一样思考，学会保护自己。', 'Piensa como un estafador. Aprende a defenderte.'),
 'how': tr('HOW TO PLAY THE BOARD GAME', '桌游玩法', 'CÓMO SE JUEGA AL JUEGO DE MESA'),
 'meta': [tr('3–4 players', '3–4 人', '3–4 jugadores'), tr('Ages 13+', '13 岁以上', 'A partir de 13 años'), tr('First to 10 points wins', '先到 10 分获胜', 'Gana quien llegue antes a 10 puntos')],
 'end1': tr('Your turn!', '轮到你了！', '¡Te toca!'), 'end2': 'scamboo.rachelzhao.com', 'end3': tr('Free Print & Play kit · Rules in English, Chinese and Spanish', '免费打印版 · 规则有英文、中文和西班牙语', 'Kit gratis Imprime y juega · Reglas en inglés, chino y español'),
 'block': tr('“Verify Identity: I block False Identity.”', '“核实身份：我挡住冒充身份。”', '“Verifica la identidad: bloqueo Identidad falsa.”'), 'fails': tr('Defense fails', '防御失败', 'La defensa falla'),
 'protect': tr('“Lizard video-calls the new ‘friend’ and sees he isn’t who he says he is.”', '“蜥蜴和这位新‘朋友’视频通话，发现他根本不是他自称的那个人。”', '“Lagarto hace una videollamada y ve que su ‘amigo’ no es quien dice ser.”'),
 'pts': tr('+2 POINTS', '+2 分', '+2 PUNTOS'), 'you': tr('YOU', '你', 'TÚ'), 'p': tr('PLAYER', '玩家', 'JUGADOR'),
 'first': tr('GOES FIRST', '先开始', 'EMPIEZA'), 'msg': tr('“I got a scam text this morning!”', '“我今天早上刚收到一条诈骗短信！”', '“¡Esta mañana me llegó un mensaje de estafa!”'),
 'earlier': tr('Chips from earlier turns', '之前几个回合收集的筹码', 'Fichas de turnos anteriores'), 'matched': tr('Every weak spot matched', '每个弱点都对上了', 'Todos los puntos débiles cubiertos'),
 'blocked': tr('Blocked!', '挡住了！', '¡Bloqueada!'), 'ifblocked': tr('If you can’t pay', '如果付不起', 'Si no puedes pagar'), 'yours': tr('Your chips', '你的筹码', 'Tus fichas'),
 'keep': tr('Keep', '留下', 'Quédatela'), 'bottom': tr('Bottom of the pile', '放回牌堆底部', 'Al fondo del mazo'), 'backdeck': tr('Back in the deck', '洗回牌堆', 'De vuelta al mazo'), 'max10': tr('No more than 10 chips', '最多 10 枚筹码', 'No más de 10 fichas'),
 'reserved': tr('Reserved', '已预约', 'Reservada'), 'empty': tr('Empty: can’t take it', '拿光了：不能拿', 'Vacío: no se puede tomar'),
 'perm': tr('Permanent tactic', '永久骗术', 'Táctica permanente'), 'chip': tr('Collected chip', '收集的筹码', 'Ficha recogida'), 'extra': tr('1 more chip of the blocked tactic', '再付 1 枚被挡住的骗术', '1 ficha más de la táctica bloqueada'),
 'win': tr('10 POINTS!', '10 分！', '¡10 PUNTOS!'), 'zero': tr('Start: 0', '起点：0', 'Inicio: 0'),
 'mat': [tr('Scammer Card', '骗子牌', 'Carta de estafador'), tr('Defense Cards', '防御牌', 'Cartas de defensa'), tr('10 chip wells', '10 个筹码槽', '10 huecos para fichas'), tr('Point track 0–10', '计分轨 0–10', 'Pista de puntos 0–10')],
 'pitch': tr('“I message Lonely Lizard pretending I’m lonely too, and tell them they’re the most interesting person I’ve ever met!”',
             '“我给孤单蜥蜴发消息，假装自己也很孤单，还说对方是我见过最有趣的人！”', '“¡Le escribo a Lagarto Solitario fingiendo que yo también me siento solo, y le digo que es la persona más interesante que he conocido!”'),
 'opts': [('A', tr('Collect 3 different', '拿 3 枚不同的', 'Recoger 3 distintas')), ('B', tr('Collect 2 matching', '拿 2 枚相同的', 'Recoger 2 iguales')), ('C', tr('Collect 1 + Reserve', '拿 1 枚 + 预约', 'Recoger 1 + reservar')),
          ('D', tr('Swap Defense', '换防御牌', 'Cambiar defensa')), ('E', tr('Attempt a scam', '尝试行骗', 'Intentar una estafa'))],
}

CH = {   # the chapters: a title card of their own, then a badge in the corner of every scene
 'box': tr('WHAT’S IN THE BOX', '盒子里有什么', 'QUÉ HAY EN LA CAJA'), 'setup': tr('SET UP', '开局准备', 'PREPARACIÓN'), 'goal': tr('THE GOAL', '游戏目标', 'EL OBJETIVO'),
 'turn': tr('YOUR TURN', '你的回合', 'TU TURNO'), 'scam': tr('ATTEMPT A SCAM', '尝试行骗', 'INTENTA UNA ESTAFA'), 'rules': tr('KEY RULES', '重点规则', 'REGLAS CLAVE'), 'win': tr('HOW TO WIN', '怎样获胜', 'CÓMO GANAR'),
}
CH_SAY = {   # what the voice says on the title card (the same words)
 'box': tr('What’s in the box?', '盒子里有什么？', '¿Qué hay en la caja?'), 'setup': tr('Set up.', '开局准备。', 'Preparación.'), 'goal': tr('The goal.', '游戏目标。', 'El objetivo.'),
 'turn': tr('Your turn.', '你的回合。', 'Tu turno.'), 'scam': tr('Attempt a scam.', '尝试行骗。', 'Intenta una estafa.'), 'rules': tr('Key rules.', '重点规则。', 'Reglas clave.'), 'win': tr('How to win.', '怎样获胜。', 'Cómo ganar.'),
}

# ------------------------------------------------------------------ art
def load(p): return Image.open(p).convert('RGBA')
CARD = {}
for f in os.listdir(os.path.join(ASSETS, 'cards')): CARD[f[:-4]] = load(os.path.join(ASSETS, 'cards', f))
CHIP = {}
for f in os.listdir(os.path.join(ASSETS, 'chips')): CHIP[f[:-4]] = load(os.path.join(ASSETS, 'chips', f))
REN = {k: Image.open(os.path.join(ASSETS, 'renders', f)).convert('RGB') for k, f in
       [('board', '01_A2_assembled.png'), ('chips', '06_chips_all_ten.png'), ('braille', '07_chip_macro_braille_notches.png'),
        ('mat', '08_player_mat_top.jpg'), ('mat3d', '09_player_mat_tracker.jpg'), ('peg', '10_point_tracker.jpg')]}

# the board's top view, cut out along its frame
BOARD = load(os.path.join(ASSETS, 'board', 'board-top-view.png'))
bm = Image.new('L', BOARD.size, 0); ImageDraw.Draw(bm).rounded_rectangle((19, 44, 2379, 1611), 46, fill=255); BOARD.putalpha(bm)
BOARD = BOARD.crop((19, 44, 2380, 1612))            # 2361 × 1568, frame to frame
PX = 4.1                                            # board pixels per millimetre
def bxy(x, y): return (BX0 + x - 19, BY0 + y - 44)    # board top-view pixels → world

# ------------------------------------------------------------------ the world (the table seen from above, in board pixels)
WW, WH = 6800, 3800
BX0, BY0 = 2000, 1116                                # where the board's frame starts
BCX, BCY = BX0 + 2361 / 2, BY0 + 1568 / 2
VICTIM_X = [165, 574, 984, 1393, 1802]
def victim_slot(i): return bxy(VICTIM_X[i] + 193, 310 + 141.5)
PILE = bxy(1554 + 193, 1018 + 141.5); DECK = bxy(1995 + 147.5, 963 + 194); DISCARD = bxy(110 + 147.5, 963 + 194)
CHIP_ORDER = ['authority', 'falseIdentity', 'fear', 'flattery', 'moneyReward', 'reciprocity', 'scarcity', 'secrecy', 'socialProof', 'urgency']
def chip_well(t): i = CHIP_ORDER.index(t); return bxy(554.5 + (i % 5) * 212.5, 1289.5 if i >= 5 else 1029.5)
VW, VH, DW, DH, SW = 88 * PX, 63 * PX, 57 * PX, 89 * PX, 70 * PX
CHIP_D = 40 * PX * 640 / 610                        # world size of a chip sprite (the sprite has a margin)

# The Player Mat is its top view (08_player_mat_top.jpg, cut out along its frame), in that picture's pixels:
# a Scammer Profile slot and a Defense Card slot at the top (finger notches at the sides), ten round chip wells in
# two rows, and the point track along the near edge: holes 0–10 for the point tracker peg.
MAT_BOX = (21, 21, 1578, 1417); MW, MH = MAT_BOX[2] - MAT_BOX[0], MAT_BOX[3] - MAT_BOX[1]
MSC = 0.51                                          # mat picture pixels → world (0.8 × its real size beside the board)
MS = 0.8                                            # cards and chips on a mat, relative to the board's size
MAT_W, MAT_H = MW * MSC, MH * MSC
GAP = 44
MAT_C = {'you': (BCX, BY0 + 1568 + GAP + MAT_H / 2), 'top': (BCX, BY0 - GAP - MAT_H / 2), 'left': (BX0 - GAP - MAT_H / 2, BCY), 'right': (BX0 + 2361 + GAP + MAT_H / 2, BCY)}
MAT_ROT = {'you': 0, 'left': -90, 'top': 180, 'right': 90}   # PIL rotation (counter-clockwise degrees)
SEATS = ['you', 'left', 'top', 'right']

def mat_point(seat, x, y):
    """A point on a player's mat (mat picture pixels, x right, y toward the player) → world."""
    cx, cy = MAT_C[seat]; dx, dy = (x - MW / 2) * MSC, (y - MH / 2) * MSC
    if seat == 'you': return (cx + dx, cy + dy)
    if seat == 'top': return (cx - dx, cy - dy)
    if seat == 'left': return (cx - dy, cy + dx)
    return (cx + dy, cy - dx)
def mat_rect(seat, a, b): return (mat_point(seat, *a), mat_point(seat, *b))
def mat_chip(seat, t): i = CHIP_ORDER.index(t); return mat_point(seat, 229 + (i % 5) * 275, 1031 if i >= 5 else 761)
def mat_scammer(seat): return mat_point(seat, 390, 345.5)
def mat_defense2(seat, k): return mat_point(seat, 969.5 + k * 24, 346 + k * 16)   # two Defense Cards share the slot, sideways
def mat_hole(seat, n): return mat_point(seat, 160 + 123.7 * n, 1273)
def won_spot(seat, k=0): return mat_point(seat, 1957 + k * 40, 463)                 # scammed victims, beside the mat
SLOT_S, SLOT_D = ((144, 99), (636, 592)), ((662, 115), (1330, 577))
WELLS_R, TRACK_R = ((81, 613), (1476, 1179)), ((128, 1240), (1520, 1306))

def mat_sprite(col):
    """The Player Mat's top view, its blue frame recoloured for the other players."""
    a = np.array(REN['mat'].crop(MAT_BOX)).astype(float)
    if col:
        r, g, b = a[..., 0], a[..., 1], a[..., 2]
        blue = (b - r > 45) & (b > 110)
        lum = np.clip((0.3 * r + 0.59 * g + 0.11 * b) / (0.3 * 55 + 0.59 * 92 + 0.11 * 173), 0, 1.6)
        for k, c in enumerate(col): a[..., k] = np.where(blue, np.clip(c * lum, 0, 255), a[..., k])
    im = Image.fromarray(a.astype(np.uint8), 'RGB').convert('RGBA')
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, im.width - 1, im.height - 1), 72, fill=255); im.putalpha(m)
    return im

def peg_sprite():
    """The point tracker seen from above: a white cap with a soft rim."""
    s = 200; im = Image.new('RGBA', (s, s), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse((8, 8, s - 8, s - 8), fill=(196, 196, 190, 255))
    d.ellipse((18, 14, s - 22, s - 26), fill=(252, 252, 249, 255))
    d.ellipse((46, 36, 92, 70), fill=(255, 255, 255, 255))
    return im.filter(ImageFilter.GaussianBlur(1.5))
PEG_D = 46

def table_bg(w, h, seed=3):
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w]
    v = 1 - 0.10 * (((xx - w / 2) / w) ** 2 + ((yy - h / 2) / h) ** 2) * 4
    base = np.array(TABLE, float)[None, None, :] * v[..., None] + rng.normal(0, 1.6, (h, w, 1))
    return Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), 'RGB')

WORLD = table_bg(WW, WH)
sh = Image.new('L', (WW, WH), 0); ImageDraw.Draw(sh).rounded_rectangle((BX0 + 10, BY0 + 26, BX0 + 2361 + 10, BY0 + 1568 + 26), 50, fill=110)
WORLD.paste((40, 38, 36), (0, 0), sh.filter(ImageFilter.GaussianBlur(26)))
WORLD.paste(BOARD, (BX0, BY0), BOARD)
MATS = {'you': mat_sprite(None), 'top': mat_sprite((204, 121, 167)), 'left': mat_sprite((0, 158, 115)), 'right': mat_sprite((230, 159, 0))}
SEAT_NAME = {'you': T['you'], 'left': T['p'] + ' 2', 'top': T['p'] + ' 3', 'right': T['p'] + ' 4'}

# ------------------------------------------------------------------ items and their sprites
SPRITES = {}
for k, im in CARD.items(): SPRITES[k] = im
for k, im in CHIP.items(): SPRITES['chip:' + k] = im
for k, im in MATS.items(): SPRITES['mat:' + k] = im
SPRITES['peg'] = peg_sprite()
VICTIM_IDS = ['slow-snail', 'brainless-buffalo', 'rancid-raccoon', 'maniac-meerkat', 'lonely-lizard', 'paranoid-pigeon', 'amiable-alpaca', 'lush-llama', 'curious-capybara',
              'generous-giraffe', 'builder-beaver', 'reckless-rhino', 'overthinking-otter', 'diligent-duck', 'friendly-frog', 'nerdy-narwhal', 'snoopy-shark', 'obnoxious-owl',
              'eager-elephant', 'worried-wombat', 'gullible-goat', 'hasty-hamster', 'kind-koala', 'thrifty-toucan', 'anxious-antelope', 'hustling-hippo', 'sweet-seal']
DEFENSE_IDS = ['fact-check', 'verify-identity', 'slow-down', 'ask-a-friend', 'report-block', 'change-password', 'two-factor', 'block-card', 'refuse-otp', 'fraud-alert', 'call-official', 'sleep-on-it', 'search-it-up', 'too-good', 'no-secrets']
SCAMMER_IDS = ['yahooze', 'scamboo', 'sagi-sushi', 'officer-whang', 'confidence-man', 'perfect-lover-alex']
def wsize(img):
    if img in VICTIM_IDS or img == 'back-victim': return VW
    if img in DEFENSE_IDS or img == 'back-defense': return DW
    if img in SCAMMER_IDS or img == 'back-scammer': return SW
    if img.startswith('chip:'): return CHIP_D
    if img.startswith('mat:'): return MAT_W
    if img == 'peg': return PEG_D
    return 200

_cache = {}
def sprite(img, px, rot, flipx=1.0):
    flipx = round(flipx, 2)   # the key and the picture must agree, or the masks below will not fit
    key = (img, int(px), int(round(rot)) % 360, flipx)
    if key in _cache: return _cache[key]
    src = SPRITES[img]; w = max(2, int(px)); h = max(2, int(px * src.height / src.width))
    im = src.resize((max(2, int(w * abs(flipx))), h), Image.BICUBIC, reducing_gap=2.0)
    if rot % 360: im = im.rotate(rot, resample=Image.BICUBIC, expand=True)
    if len(_cache) > 3000: _cache.clear()
    _cache[key] = im; return im

_acache, _scache = {}, {}
def alpha_of(img, px, rot, flip, al):
    key = (img, int(px), int(round(rot)) % 360, round(flip, 2), al); spr = sprite(img, px, rot, flip)
    if key not in _acache or _acache[key].size != spr.size:
        if len(_acache) > 3000: _acache.clear()
        a = spr.split()[3]; _acache[key] = a if al >= 1 else a.point(lambda v: int(v * al))
    return _acache[key]
def shadow_of(img, px, rot, flip, blur, al):
    key = (img, int(px), int(round(rot)) % 360, round(flip, 2), blur, al)
    if key not in _scache:
        if len(_scache) > 3000: _scache.clear()
        a = sprite(img, px, rot, flip).split()[3]; big = Image.new('L', (a.width + blur * 2, a.height + blur * 2), 0); big.paste(a, (blur, blur))
        _scache[key] = big.point(lambda v: int(v * 0.42 * al)).filter(ImageFilter.GaussianBlur(blur))
    return _scache[key]

class Item:
    def __init__(self, img, x, y, rot=0, z=1, alpha=1.0, scale=1.0, stack=0):
        self.img, self.x, self.y, self.rot, self.z, self.alpha, self.scale, self.stack = img, x, y, rot, z, alpha, scale, stack
        self.lift = 0.0; self.flip = 1.0; self.back = None
    def copy(self):
        n = Item(self.img, self.x, self.y, self.rot, self.z, self.alpha, self.scale, self.stack); n.lift, n.flip, n.back = self.lift, self.flip, self.back; return n

# ------------------------------------------------------------------ scenes
def ease(k): k = max(0.0, min(1.0, k)); return k * k * (3 - 2 * k)
def lerp(a, b, k): return a + (b - a) * k
SC = []
class Scene:
    def __init__(self, chapter, cap, dur, kind='table', cam=None, state=None, **kw):
        self.chapter, self.cap, self.dur, self.kind, self.state = chapter, cap, dur, kind, dict((k, v.copy()) for k, v in (state or {}).items())
        self.cam = cam or [(0, (BCX, BCY, 3000))]
        self.anims, self.marks, self.bubbles, self.extra, self.events = [], [], [], [], []
        self.kw = kw
        self.say = kw.get('say') or ((cap or '') + (' ' + kw['say_more'] if kw.get('say_more') else '')) or None
        self.va = kw.get('va', VOICE_AT)                 # when the line starts, and how long the scene holds after it
        if self.say in VOICE: self.dur = max(self.dur, self.va + VOICE[self.say]['dur'] + kw.get('vt', VOICE_TAIL))
    def when(self, key, off=0.0):
        """About when the voice says `key` (by its place in the line: the voice keeps a steady pace)."""
        i = self.say.find(key)
        if i < 0: raise ValueError('%r is not in the line %r' % (key, self.say))
        vd = VOICE[self.say]['dur'] if self.say in VOICE else max(1.0, self.dur - self.va - VOICE_TAIL)
        return round(self.va + vd * i / max(1, len(self.say)) + off, 2)
    # an item moves, flips, fades… between t0 and t1
    def move(self, name, t0, t1, arc=0.0, **to):
        self.anims.append(dict(name=name, t0=t0, t1=t1, arc=arc, to=to)); self.events.append(t1)
        return self
    def add(self, name, item, t=0.0):
        it = item.copy(); it.alpha = 0 if t > 0 else item.alpha
        self.state[name] = it
        if t > 0: self.anims.append(dict(name=name, t0=t, t1=t + 0.35, arc=0, to={'alpha': item.alpha}))
        return self
    def mark(self, kind, geo, t0=0.0, t1=None, label=None):   # highlights in world coordinates
        self.marks.append(dict(kind=kind, geo=geo, t0=t0, t1=t1 if t1 is not None else 99, label=label)); return self
    def bubble(self, text, at, t0, t1=None, w=760, tail='down', dx=0):   # dx moves the box sideways; its tail stays at `at`
        self.bubbles.append(dict(text=text, at=at, t0=t0, t1=t1 if t1 is not None else 99, w=w, tail=tail, dx=dx)); return self
    def at(self, t):
        st = {k: v.copy() for k, v in self.state.items()}
        for a in self.anims:
            it = st.get(a['name'])
            if it is None: continue
            k = ease((t - a['t0']) / max(1e-6, a['t1'] - a['t0']))
            if t < a['t0']: k = 0
            raw = max(0.0, min(1.0, (t - a['t0']) / max(1e-6, a['t1'] - a['t0'])))
            for p, v in a['to'].items():
                if p == 'flipto':   # turn the card over to another face halfway
                    it.flip = abs(math.cos(math.pi * raw)) if 0 < raw < 1 else 1.0
                    if raw >= 0.5: it.img = v
                else:
                    setattr(it, p, lerp(getattr(it, p), v, k))
            if a['arc'] and 0 < raw < 1: it.lift = max(it.lift, a['arc'] * math.sin(math.pi * raw))
        return st
    def end_state(self):
        st = {k: v.copy() for k, v in self.state.items()}
        for a in self.anims:
            it = st.get(a['name'])
            if it is None: continue
            for p, v in a['to'].items():
                if p == 'flipto': it.img = v; it.flip = 1.0
                else: setattr(it, p, v)
            it.lift = 0
        return {k: v for k, v in st.items() if v.alpha > 0.001}
    def cam_at(self, t):
        ks = self.cam
        if t <= ks[0][0]: return ks[0][1]
        for (t0, c0), (t1, c1) in zip(ks, ks[1:]):
            if t0 <= t <= t1:
                k = ease((t - t0) / (t1 - t0)); return tuple(lerp(a, b, k) for a, b in zip(c0, c1))
        return ks[-1][1]

def scene(*a, **kw):
    s = Scene(*a, **kw); SC.append(s); return s
def nxt(*a, **kw):   # a scene that starts where the last one ended
    kw['state'] = SC[-1].end_state() if SC and SC[-1].kind == 'table' else (TABLE_STATE[0] if TABLE_STATE else {})
    s = scene(*a, **kw); TABLE_STATE[:] = []; return s
TABLE_STATE = []
def chapter(key):   # a title card with just the chapter's name (the table waits underneath)
    if SC and SC[-1].kind == 'table': TABLE_STATE[:] = [SC[-1].end_state()]
    scene(key, None, 2.0, kind='chapter', say=CH_SAY[key], va=0.3, vt=0.55)

def cam_fit(pts, side=False, cap=True, pad=70):
    """The camera (centre x, centre y, width) that shows every point clear of the badge and the caption."""
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    x0, x1, y0, y1 = min(xs) - pad, max(xs) + pad, min(ys) - pad, max(ys) + pad
    fx0, fx1 = (0.02, 0.70) if side else (0.02, 0.98)
    fy0, fy1 = 0.11, (0.76 if cap and not side else 0.97)
    w = max((x1 - x0) / (fx1 - fx0), (y1 - y0) / (fy1 - fy0) * W / H); h = w * H / W
    return ((x0 + x1) / 2 + (0.5 - (fx0 + fx1) / 2) * w, (y0 + y1) / 2 + (0.5 - (fy0 + fy1) / 2) * h, w)
def mat_corners(seat, pad=0): return [mat_point(seat, -pad, -pad), mat_point(seat, MW + pad, MH + pad)]

# cameras (centre x, centre y, width) in world pixels
BOARD_PTS = [(BX0, BY0), (BX0 + 2361, BY0 + 1568)]
CAM_BOARD = cam_fit(BOARD_PTS, pad=60)
CAM_WIDE = cam_fit(BOARD_PTS + mat_corners('you') + mat_corners('top') + mat_corners('left') + mat_corners('right'), side=True, pad=40)
CAM_PLAY = cam_fit([bxy(400, 900), bxy(2310, 900)] + mat_corners('you', 20), pad=40)
RES = mat_point('you', -400, 463)                    # a reserved victim lies by your mat (the mat has no slot for it)
RS = 0.8
CAM_RESV = cam_fit([victim_slot(0), (BX0 + 140, BY0 + 250), (RES[0] - VW * RS / 2, RES[1] + VH * RS / 2)] + mat_corners('you'), side=True, pad=50)
CAM_MAT = cam_fit([(RES[0] - VW * RS / 2 - 40, RES[1] - VH * RS / 2 - 120)] + mat_corners('you', 10), pad=40)
CAM_TELL = cam_fit([(RES[0] - VW * RS / 2 - 60, RES[1] - 700)] + mat_corners('you', 10), side=True, pad=40)
CAM_DEFS = cam_fit(BOARD_PTS + mat_corners('you') + mat_corners('top') + [(RES[0] - 600, RES[1])], side=True, pad=40)
CAM_CTR = cam_fit([(RES[0] - 700, RES[1] - 420), (RES[0] + 300, RES[1] + 320)] + [mat_point('you', 200, 0)], pad=60)
WON = won_spot('you')
CAM_SCORE = cam_fit([bxy(440, 920), bxy(1530, 1420), (WON[0] + VW * 0.4 + 40, WON[1] - VH * 0.6)] + mat_corners('you', 10), side=True, pad=40)
CAM_TOP = cam_fit([(BX0, BY0 - 800), (BX0 + 2361, BY0 + 1400)], pad=40)
CAM_WIN = cam_fit([mat_point('you', 0, 900), (WON[0] + VW * 0.4 + 60, WON[1] - VH * 0.6 - 200)] + [mat_point('you', MW, MH + 20)], pad=50)

# ------------------------------------------------------------------ the script
V5 = ['lonely-lizard', 'slow-snail', 'generous-giraffe', 'snoopy-shark', 'diligent-duck']
SCAMMER_OF = {'you': 'sagi-sushi', 'left': 'yahooze', 'top': 'officer-whang', 'right': 'perfect-lover-alex'}
DROT = (-3, 4)
E = 99   # "until the end of the scene" (a scene grows to fit its voice-over)
DEF_ROT = lambda seat, k: MAT_ROT[seat] + 90 + DROT[k]   # a Defense Card lies sideways in the mat's slot

scene('box', None, 4.6, kind='title', say=tr('Welcome to Scamboo! Let’s learn how to play the board game.', '欢迎来到 Scamboo！一起来学学这款桌游怎么玩吧。',
                                              '¡Te damos la bienvenida a Scamboo! Vamos a aprender a jugar a este juego de mesa.'))

# ---- what's in the box
chapter('box')
s = scene('box', tr('First, the main board. Five victims go along the top, the chips go in these ten wells, and the cards sit in their piles at the sides.',
                    '先看主游戏板。上面一排放 5 位受害者，筹码放进中间这十个格子，两边放卡牌的牌堆。',
                    'Primero, el tablero principal. Arriba van cinco víctimas, las fichas van en estos diez huecos, y a los lados están los mazos de cartas.'), 7.0, cam=[(0, CAM_BOARD)])
k1, k2, k3 = s.when(tr('Five victims', '5 位受害者', 'cinco víctimas')), s.when(tr('ten wells', '十个格子', 'diez huecos')), s.when(tr('at the sides', '两边', 'a los lados'))
s.mark('rect', (bxy(150, 295), bxy(2203, 612)), k1 - 0.2, k2 + 0.8)
s.mark('rect', (bxy(440, 920), bxy(1530, 1420)), k2 - 0.2, k3 + 0.6)
for a, b in [((96, 949), (419, 1370)), ((1540, 1004), (1954, 1319)), ((1981, 949), (2304, 1370))]: s.mark('rect', (bxy(*a), bxy(*b)), k3 - 0.1, E)
scene('box', tr('There are twenty-seven Victim Cards. Each one shows how many points it’s worth, and the tactics that victim is vulnerable to. You need one chip for each.',
                '一共有 27 张受害者卡。每张都写着值几分，还有这位受害者容易被哪些骗术骗到：每种骗术要一枚筹码。',
                'Hay veintisiete cartas de víctima. Cada una muestra cuántos puntos vale y a qué tácticas es vulnerable esa víctima: necesitas una ficha de cada una.'), 6.0, kind='card', card='rancid-raccoon')
s = SC[-1]; s.kw['marks'] = [('circle', (0.926, 0.098, 0.055), s.when(tr('points', '几分', 'puntos'), -0.2)), ('rect', (0.325, 0.665, 0.67, 0.955), s.when(tr('vulnerable to', '容易被哪些骗术', 'vulnerable'), -0.2))]
scene('box', tr('There are fifty chips: five each of ten scam tactics, like Urgency, Fear and Flattery.', '一共有 50 枚筹码：十种骗术，每种 5 枚，比如“制造紧迫”“恐吓威胁”和“甜言蜜语”。',
                'Hay cincuenta fichas: cinco de cada una de las diez tácticas de estafa, como Urgencia, Miedo y Halagos.'), 5.6, kind='render', render='chips', kb=((0.5, 0.57, 1.02), (0.5, 0.56, 1.16)))
scene('box', tr('Every chip has raised letters, braille and notches, so you can tell them apart just by touch.', '每枚筹码都有凸起的文字、盲文和刻口，用手一摸就能分辨。',
                'Cada ficha tiene letras en relieve, braille y muescas, así que puedes distinguirlas solo con el tacto.'), 5.6, kind='render', render='braille', kb=((0.42, 0.5, 1.0), (0.4, 0.52, 1.18)))
s = scene('box', tr('Fifteen Defense Cards protect victims. Each one lists three tactics, and it can block one of them. Keep yours secret!', '15 张防御牌用来保护受害者。每张列出三种骗术，可以挡住其中一种。你的防御牌可别给别人看！',
                    'Quince cartas de defensa protegen a las víctimas. Cada una muestra tres tácticas y puede bloquear una de ellas. ¡Guarda las tuyas en secreto!'), 6.4, kind='card', card='verify-identity')
s.kw['marks'] = [('rect', (0.03, 0.765, 0.97, 0.975), s.when(tr('three tactics', '三种骗术', 'tres tácticas'), -0.2))]
s = scene('box', tr('Your Scammer Card gives you two tactics for free, in every single scam. They never get used up.', '你的骗子牌在每次行骗时，都免费给你两种骗术，永远不会用掉。',
                    'Tu carta de estafador te da dos tácticas gratis en cada estafa. Nunca se gastan.'), 5.6, kind='card', card='sagi-sushi')
s.kw['marks'] = [('rect', (0.03, 0.62, 0.97, 0.97), s.when(tr('two tactics', '两种骗术', 'dos tácticas'), -0.2))]
s = scene('box', tr('Everyone gets a Player Mat. Your Scammer Card goes here, your Defense Cards go here, your chips go in these ten wells, and along the bottom is your point track, from zero to ten.',
                    '每人一块玩家垫。骗子牌放这里，防御牌放这里，筹码放进这十个圆槽，最下面一排是计分轨，从 0 到 10。',
                    'Cada jugador tiene un tablero de jugador. Aquí va tu carta de estafador, aquí tus cartas de defensa, tus fichas van en estos diez huecos, y abajo está tu pista de puntos, del cero al diez.'),
          9.0, kind='photo', side=True, photos=[dict(img='matcut', cx=700, cy=548, h=872, t0=0.0)])
ks = [s.when(k) for k in tr(['Scammer Card goes', 'Defense Cards go', 'chips go', 'point track'], ['骗子牌放', '防御牌放', '筹码放进', '计分轨'], ['carta de estafador', 'cartas de defensa', 'tus fichas', 'pista de puntos'])]
s.kw['pmarks'] = [(0, 'rect', SLOT_S, ks[0] - 0.2, ks[1] - 0.1, T['mat'][0]), (0, 'rect', SLOT_D, ks[1] - 0.2, ks[2] - 0.1, T['mat'][1]),
                  (0, 'rect', WELLS_R, ks[2] - 0.2, ks[3] - 0.1, T['mat'][2]), (0, 'rect', TRACK_R, ks[3] - 0.2, E, T['mat'][3])]
s = scene('box', tr('And this little peg is your point tracker. It starts at zero, and moves up the track every time you score.', '这个白色的小插钉，就是你的计分标记。它从 0 开始，每次得分就沿着计分轨往前移。',
                    'Y esta pequeña clavija es tu marcador de puntos. Empieza en el cero y avanza por la pista cada vez que sumas puntos.'), 6.4, kind='photo')
s.kw['photos'] = [dict(img='peg', cx=330, cy=440, h=540, t0=0.2, frame=True), dict(img='mat3d', cx=1275, cy=470, w=1180, t0=s.when(tr('It starts', '它从', 'Empieza'), -0.3), frame=True)]
s.kw['pmarks'] = [(1, 'circle', (541, 402, 62), s.when(tr('moves up', '往前移', 'avanza'), -0.2), E, None)]

# ---- set up
chapter('setup')
s = nxt('setup', tr('To set up, put five victims face up on the board, sort the chips into their wells, and place the Defense Cards face down.',
                    '开局时，在主游戏板上翻开 5 位受害者，把筹码分好放进格子，防御牌背面朝上放好。',
                    'Para preparar la partida, pon cinco víctimas boca arriba en el tablero, reparte las fichas en sus huecos y deja las cartas de defensa boca abajo.'), 6.0, cam=[(0, CAM_BOARD)])
s.add('pile', Item('back-victim', PILE[0], PILE[1], z=1, stack=4), 0.2)
for i, v in enumerate(V5):
    s.add('v%d' % i, Item('back-victim', PILE[0], PILE[1], z=2 + i), 0.6 + i * 0.45)
    x, y = victim_slot(i); s.move('v%d' % i, 0.65 + i * 0.45, 1.15 + i * 0.45, arc=0.25, x=x, y=y); s.move('v%d' % i, 1.2 + i * 0.45, 1.55 + i * 0.45, flipto=v)
tc = max(2.0, s.when(tr('sort the chips', '把筹码', 'reparte las fichas'), -0.2))
for i, t in enumerate(CHIP_ORDER):
    x, y = chip_well(t); s.add('s:' + t, Item('chip:' + t, x, y - 160, z=3, stack=5), tc + i * 0.12); s.move('s:' + t, tc + i * 0.12, tc + 0.4 + i * 0.12, y=y)
td = max(tc + 1.6, s.when(tr('Defense Cards', '防御牌', 'cartas de defensa'), -0.2))
s.add('deck', Item('back-defense', DECK[0], DECK[1] - 160, z=2, stack=4), td); s.move('deck', td, td + 0.4, y=DECK[1])
s = nxt('setup', tr('Then each player takes a Player Mat, a Scammer Card face up, and two Defense Cards, and puts their point tracker on zero. Keep your Defense Cards hidden, and your chips in plain view.',
                    '然后每位玩家拿一块玩家垫、一张正面朝上的骗子牌和两张防御牌，再把计分标记插在 0 上。防御牌不给别人看，筹码要让大家都看得见。',
                    'Después, cada jugador toma un tablero de jugador, una carta de estafador boca arriba y dos cartas de defensa, y pone su marcador de puntos en el cero. Tus cartas de defensa, en secreto; tus fichas, a la vista de todos.'), 9.0,
        cam=[(0, CAM_BOARD), (1.0, CAM_WIDE)], side=True)
tsc, tdf, tpg = s.when(tr('Scammer Card', '骗子牌', 'carta de estafador'), -0.3), s.when(tr('two Defense', '两张防御牌', 'dos cartas'), -0.3), s.when(tr('point tracker', '计分标记', 'marcador'), -0.2)
tsc, tdf = max(tsc, 2.3), max(tdf, 3.9)
for j, seat in enumerate(SEATS):
    x, y = MAT_C[seat]; ox = {'you': (0, 700), 'left': (-700, 0), 'top': (0, -700), 'right': (700, 0)}[seat]
    s.add('mat:' + seat, Item('mat:' + seat, x + ox[0], y + ox[1], rot=MAT_ROT[seat], z=0), 0.8 + j * 0.3); s.move('mat:' + seat, 0.8 + j * 0.3, 1.5 + j * 0.3, x=x, y=y)
    sx, sy = mat_scammer(seat)
    s.add('sc:' + seat, Item('back-scammer', BCX, BCY, rot=MAT_ROT[seat], z=4, scale=MS), tsc + j * 0.3); s.move('sc:' + seat, tsc + j * 0.3, tsc + 0.6 + j * 0.3, arc=0.3, x=sx, y=sy)
    s.move('sc:' + seat, tsc + 0.7 + j * 0.3, tsc + 1.1 + j * 0.3, flipto=SCAMMER_OF[seat])
    for k in range(2):
        dx, dy = mat_defense2(seat, k); nm = 'df%d:%s' % (k + 1, seat); t0 = tdf + j * 0.35 + k * 0.18
        s.add(nm, Item('back-defense', DECK[0], DECK[1], rot=MAT_ROT[seat], z=4 + k, scale=MS), t0)
        s.move(nm, t0, t0 + 0.7, arc=0.3, x=dx, y=dy, rot=DEF_ROT(seat, k))
    hx, hy = mat_hole(seat, 0); tp_ = max(tpg, tdf + 2.2) + j * 0.15
    s.add('peg:' + seat, Item('peg', hx, hy - 40, z=6), tp_); s.move('peg:' + seat, tp_, tp_ + 0.5, arc=0.4, y=hy)

# ---- the goal (the idea of the game, on its own cards)
chapter('goal')
s = scene('goal', tr('You’re a scammer, and your goal is to be the first to reach ten points. To scam a victim, you need chips that match their weak spots: one chip for each icon on the card.',
                     '你是一名骗子，目标是最先拿到 10 分。要骗到一位受害者，就得收集和他弱点对得上的筹码：卡上一个图标，就要一枚筹码。',
                     'Eres un estafador, y tu objetivo es ser el primero en llegar a diez puntos. Para estafar a una víctima, necesitas fichas que coincidan con sus puntos débiles: una ficha por cada icono de la carta.'), 8.2, kind='match', phase='match')
s.kw['lead'] = max(0.0, s.when(tr('you need chips', '就得收集', 'necesitas fichas'), -1.0))
s = scene('goal', tr('But watch out: your rivals can stop you! Here, Verify Identity blocks False Identity, so this scam is blocked.',
                     '但要小心，对手可以挡住你！这里，“核实身份”挡住了“冒充身份”，这次行骗就被挡下了。',
                     'Pero cuidado: ¡tus rivales pueden detenerte! Aquí, “Verifica la identidad” bloquea “Identidad falsa”, así que esta estafa queda bloqueada.'), 7.6, kind='match', phase='block')
s.kw['lead'] = max(0.0, s.when(tr('Here', '这里', 'Aquí'), -0.4))

# ---- your turn (five actions); each example starts from an empty Player Mat
chapter('turn')
s = nxt('turn', tr('So, who goes first? Whoever most recently got a scam message! After that, take turns clockwise.',
                   '那么，谁先开始？最近一次收到诈骗信息的人先来！之后大家按顺时针轮流。',
                   'Entonces, ¿quién empieza? ¡Quien haya recibido un mensaje de estafa más recientemente! Después, se juega por turnos en el sentido de las agujas del reloj.'), 6.0, cam=[(0, CAM_WIDE)], side=True)
t_msg, t_cw = s.when(tr('Whoever', '最近一次', 'Quien haya')), s.when(tr('clockwise', '顺时针', 'agujas'), -0.3)
s.bubble(T['msg'], mat_point('you', MW / 2, 60), t_msg, t_cw + 0.2, w=900)
s.extra.append(('first', 'you', t_msg + 0.9, E)); s.extra.append(('clockwise', t_cw))
for seat, chips in [('left', ['fear', 'reciprocity', 'urgency']), ('top', ['falseIdentity', 'moneyReward', 'socialProof']), ('right', ['authority', 'secrecy'])]:
    for k, t in enumerate(chips):
        x, y = mat_chip(seat, t); s.add('o:%s:%s' % (seat, t), Item('chip:' + t, x, y, rot=MAT_ROT[seat], z=5, scale=MS), 0.2 + k * 0.1)
s = nxt('turn', tr('On your turn, you do just one of these five things.', '轮到你时，从这五件事里选一件做。', 'En tu turno, haz solo una de estas cinco cosas.'), 4.6,
        cam=[(0, CAM_WIDE), (1.6, CAM_PLAY)])
s.extra.append(('options', 0.4))
def take(s, t, t0, name, src=None):
    x, y = chip_well(t) if src is None else src; tx, ty = mat_chip('you', t)
    s.add(name, Item('chip:' + t, x, y, z=8), t0); s.move(name, t0 + 0.05, t0 + 0.75, arc=0.22, x=tx, y=ty, scale=MS)
def clear_mat(s, names, t0):   # the example is over: its chips leave the mat before the next one
    for k, nm in enumerate(names): s.move(nm, t0 + k * 0.1, t0 + 0.6 + k * 0.1, alpha=0.0)
s = nxt('turn', tr('A: take three different chips.', 'A：拿 3 枚不同的筹码。', 'A: toma tres fichas distintas.'), 4.6, cam=[(0, CAM_PLAY)])
for i, t in enumerate(['urgency', 'authority', 'scarcity']):
    s.mark('circle', (chip_well(t), 104), 0.3 + i * 0.35, 3.0); take(s, t, 0.8 + i * 0.35, 'm:' + t)
s.extra.append(('optpill', 'A', 0.1)); clear_mat(s, ['m:urgency', 'm:authority', 'm:scarcity'], s.dur - 1.1)
s = nxt('turn', tr('B: take two chips of the same kind, as long as at least two are left.', 'B：拿 2 枚同一种筹码，前提是这种至少还剩 2 枚。', 'B: toma dos fichas del mismo tipo, siempre que queden al menos dos.'), 4.6, cam=[(0, CAM_PLAY)])
s.mark('circle', (chip_well('flattery'), 104), 0.3, 3.0); take(s, 'flattery', 0.8, 'm:flattery'); take(s, 'flattery', 1.3, 'm:flattery2')
s.extra.append(('optpill', 'B', 0.1)); clear_mat(s, ['m:flattery', 'm:flattery2'], s.dur - 1.1)
lx, ly = victim_slot(0)
def res_rect(pad=14): return ((RES[0] - VW * RS / 2 - pad, RES[1] - VH * RS / 2 - pad), (RES[0] + VW * RS / 2 + pad, RES[1] + VH * RS / 2 + pad))
RES_TAG = (RES[0], RES[1] - VH * RS / 2 - 70)
def reserved(s, a0, a1=E): s.extra.append(('counter', RES_TAG, T['reserved'], a0, a1))
s = nxt('turn', tr('C: take any one chip, and reserve a face-up victim. Now only you can scam them, and a new victim fills the spot.',
                   'C：任拿 1 枚筹码，并预约一位翻开的受害者。这样只有你能骗他，空出的位置再补一张新的。',
                   'C: toma una ficha cualquiera y reserva una víctima boca arriba. Así solo tú puedes estafarla, y una víctima nueva ocupa su lugar.'), 8.0,
        cam=[(0, CAM_PLAY), (0.5, CAM_RESV)], side=True)
take(s, 'falseIdentity', 0.9, 'm:falseIdentity')
tr0 = max(1.9, s.when(tr('reserve', '预约', 'reserva'), -0.3))
s.mark('rect', ((lx - VW / 2 - 14, ly - VH / 2 - 14), (lx + VW / 2 + 14, ly + VH / 2 + 14)), tr0 - 0.6, tr0 + 1.2)
s.move('v0', tr0, tr0 + 1.0, arc=0.3, x=RES[0], y=RES[1], scale=RS)
reserved(s, tr0 + 1.2); s.mark('rect', res_rect(), tr0 + 1.2, E)
tn = max(tr0 + 1.6, s.when(tr('a new victim', '空出的', 'una víctima nueva'), -0.3))
s.add('v5', Item('back-victim', PILE[0], PILE[1], z=6), tn); s.move('v5', tn + 0.1, tn + 0.9, arc=0.22, x=lx, y=ly); s.move('v5', tn + 1.1, tn + 1.6, flipto='reckless-rhino')
s.extra.append(('optpill', 'C', 0.1)); clear_mat(s, ['m:falseIdentity'], s.dur - 1.1)
s = nxt('turn', tr('D: swap a Defense Card. Discard one, draw two, keep one, and put the other at the bottom of the pile.', 'D：换防御牌。弃掉一张，抽两张，留下一张，另一张放回牌堆底部。',
                   'D: cambia una carta de defensa. Descarta una, saca dos, quédate con una y pon la otra al fondo del mazo.'), 7.0,
        cam=[(0, CAM_RESV), (0.8, CAM_PLAY)])
s.extra.append(('optpill', 'D', 0.1)); reserved(s, 0)
d1x, d1y = mat_defense2('you', 0)
s.mark('rect', mat_rect('you', *SLOT_D), 0.6, 1.6)
s.move('df1:you', 1.0, 2.0, arc=0.3, x=DISCARD[0], y=DISCARD[1], rot=0, scale=1.0)
SW1 = [bxy(1549 + k * 360, 1150) for k in range(2)]
for k, nm in enumerate(['sw1', 'sw2']):
    s.add(nm, Item('back-defense', DECK[0], DECK[1], z=9 + k), 2.2 + k * 0.3); s.move(nm, 2.3 + k * 0.3, 3.1 + k * 0.3, arc=0.25, x=SW1[k][0], y=SW1[k][1], scale=1.15, lift=0.3)
s.extra.append(('tag', (SW1[0][0], SW1[0][1] - 270), T['keep'], 3.6, 5.2, (0, 158, 115))); s.extra.append(('tag', (SW1[1][0] + 60, SW1[1][1] - 270), T['bottom'], 3.6, 5.2, NAVY))
s.move('sw1', 5.0, 5.9, arc=0.3, x=d1x, y=d1y, scale=MS, rot=DEF_ROT('you', 0), lift=0.0)
s.move('sw2', 5.2, 6.2, arc=0.3, x=DECK[0], y=DECK[1], scale=1.0, rot=0, lift=0.0, z=1)   # slides under the Defense deck
s = nxt('turn', tr('E: try a scam! Let’s see how that works.', 'E：尝试行骗！我们来看看怎么做。', 'E: ¡intenta una estafa! Veamos cómo funciona.'), 4.8, cam=[(0, CAM_PLAY), (0.8, CAM_RESV)], side=True)
s.extra.append(('optpill', 'E', 0.1)); reserved(s, 0)
for k, (nm, t) in enumerate([('m:urgency', 'urgency'), ('m:authority', 'authority'), ('m:flattery2', 'flattery'), ('m:falseIdentity', 'falseIdentity')]):
    x, y = mat_chip('you', t); s.add(nm, Item('chip:' + t, x, y, z=8, scale=MS), 0.5 + k * 0.15)
s.extra.append(('tag', mat_point('you', MW / 2, 520), T['earlier'], 0.6, E, NAVY))

# ---- attempt a scam
chapter('scam')
LIZ_NEEDS = (0.02, 0.57, 0.98, 0.93)
s = nxt('scam', tr('Pick a face-up victim, or the one you reserved. Pay one chip for each icon. And remember, your Scammer Card’s tactics count too, for free.',
                   '选一位翻开的受害者，或者你预约的那位。卡上每个图标付一枚筹码。别忘了，骗子牌上的骗术也算，而且免费。',
                   'Elige una víctima boca arriba, o la que reservaste. Paga una ficha por cada icono. Y recuerda: las tácticas de tu carta de estafador también cuentan, gratis.'), 9.0,
        cam=[(0, CAM_RESV), (1.0, CAM_MAT)])
sx, sy = mat_scammer('you'); fx, fy = mat_chip('you', 'flattery')
tperm, tchip = max(2.6, s.when(tr('Scammer Card’s', '骗子牌上', 'carta de estafador'), -0.2)), max(1.6, s.when(tr('Pay one chip', '每个图标付', 'Paga una ficha'), -0.2))
s.mark('rect', ((sx - SW * MS / 2 - 12, sy + 0.08 * SW * MS), (sx + SW * MS / 2 + 12, sy + SW * MS / 2 + 12)), tperm, E, label=T['perm'])
s.mark('circle', ((fx, fy), 84), tchip, tchip + 2.0, label=T['chip'])
s.move('m:flattery2', tchip + 1.8, tchip + 2.8, arc=0.3, x=RES[0] + 40, y=RES[1] + 20, scale=0.8)
reserved(s, 0)
s.extra.append(('inset', 'lonely-lizard', 0.4, E, [('rect', LIZ_NEEDS, 1.0, GOLD)],
                [(tperm + 0.2, tr('False Identity · Scammer Card', '冒充身份 · 骗子牌', 'Identidad falsa · carta de estafador')), (tchip + 0.4, tr('Flattery · collected chip', '甜言蜜语 · 收集的筹码', 'Halagos · ficha recogida'))]))
s = nxt('scam', tr('Then tell your scam as a short story, using those tactics. Like this:', '然后用这些骗术，把你的骗局讲成一个小故事，比如：', 'Después cuenta tu estafa como una historia corta, usando esas tácticas. Por ejemplo:'), 9.0,
        cam=[(0, CAM_MAT), (1.0, CAM_TELL)], side=True, say_more=T['pitch'])
s.bubble(T['pitch'], mat_point('you', 390, 90), 1.0, E, w=1160)
reserved(s, 0); s.extra.append(('inset', 'lonely-lizard', 0, E, [('rect', LIZ_NEEDS, 0, (0, 158, 115))]))
DEFC = (RES[0] - 400, RES[1] - 20)                   # where the defender's card lands, by the reserved victim
DEFCHIP = (DEFC[0] - 230, DEFC[1] + 40)
VI_FALSE = (0.03, 0.775, 0.345, 0.975)               # False Identity on the Verify Identity card
s = nxt('scam', tr('Rivals can defend. They play a Defense Card that shares a tactic with the victim, name it, pay one chip of it, and say how they’d protect the victim.',
                   '对手可以防御：打出一张防御牌，说出牌上和受害者卡上都有的一种骗术，付 1 枚这种筹码，再说说怎样保护受害者。',
                   'Los rivales pueden defender: juegan una carta de defensa que comparta una táctica con la víctima, la nombran, pagan una ficha de esa táctica y dicen cómo protegerían a la víctima.'), 10.4,
        cam=[(0, CAM_TELL), (1.0, CAM_DEFS)], side=True)
tpl, tpay, tsay = max(1.0, s.when(tr('play a Defense', '打出', 'juegan'), -0.2)), s.when(tr('pay one chip', '付 1 枚', 'pagan'), -0.2), s.when(tr('say how', '再说说', 'dicen cómo'), -0.2)
tpay = max(tpay, tpl + 2.0); tsay = max(tsay, tpay + 1.2)
s.move('df1:top', tpl, tpl + 0.5, flipto='verify-identity'); s.move('df1:top', tpl + 0.6, tpl + 1.6, arc=0.3, x=DEFC[0], y=DEFC[1], rot=0, scale=0.9)
BDX = 150 if LANG == 'es' else 0   # clear of the wider Spanish chapter badge
s.bubble(T['block'], mat_point('top', MW / 2, -40), tpl + 0.4, tsay - 0.2, w=760, dx=BDX)
s.move('o:top:falseIdentity', tpay, tpay + 0.8, arc=0.25, x=DEFCHIP[0], y=DEFCHIP[1], rot=0, scale=0.8)
s.mark('rect', ((DEFCHIP[0] - 110, DEFC[1] - 200), (RES[0] + VW * RS / 2 + 20, RES[1] + VH * RS / 2 + 30)), tpay + 0.6, E)
s.bubble(T['protect'], mat_point('top', MW / 2, -40), tsay, E, w=900, dx=BDX)
reserved(s, 0); s.extra.append(('inset', 'verify-identity', tpl + 0.8, E, [('rect', VI_FALSE, tpl + 0.8 + 1.0, GOLD)]))
s = nxt('scam', tr('But you can still push through: pay one more chip of the blocked tactic, and the defense fails!',
                   '但你还可以压过去：再付 1 枚被挡住的那种筹码，防御就失败了！', 'Pero aún puedes seguir adelante: paga una ficha más de la táctica bloqueada, ¡y la defensa falla!'), 6.6, cam=[(0, CAM_DEFS), (1.0, CAM_CTR)])
fx, fy = mat_chip('you', 'falseIdentity')
s.mark('circle', ((fx, fy), 84), 1.0, 2.8, label=T['extra'])
s.move('m:falseIdentity', 2.0, 3.0, arc=0.3, x=RES[0] - 60, y=RES[1] + 60, scale=0.8)
tf = max(3.4, s.when(tr('the defense fails', '防御就失败', 'la defensa falla'), -0.2))
s.extra.append(('cross', DEFC, tf, E)); s.extra.append(('stamp', (DEFC[0], DEFC[1] - 230), T['fails'], tf + 0.2, E))
reserved(s, 0)
s = nxt('scam', tr('If you can’t pay, the scam is blocked: no points, and the victim goes to the bottom of the Victim pile.',
                   '如果付不起，行骗就被挡住：不得分，受害者放到受害者牌堆底部。', 'Si no puedes pagar, la estafa queda bloqueada: no hay puntos, y la víctima va al fondo del mazo de víctimas.'), 6.4,
        cam=[(0, CAM_CTR), (1.0, CAM_RESV)], side=True)
s.add('ghost', Item(V5[0], RES[0], RES[1], z=12, scale=RS, alpha=0.9), 0.9)
s.move('ghost', 1.8, 3.0, arc=0.3, x=PILE[0], y=PILE[1], scale=1.0); s.move('ghost', 2.1, 2.7, flipto='back-victim'); s.move('ghost', 4.2, 4.8, alpha=0.0)
s.extra.append(('tag', RES_TAG, T['ifblocked'], 0.9, 2.2, RED)); s.mark('rect', (bxy(1549, 1013), bxy(1945, 1310)), 2.8, E)
reserved(s, 2.3)
s = nxt('scam', tr('But this time you paid, so the scam works! Take the victim, and move your point tracker up two. All the chips you used go back to the supply.',
                   '但这次你付了，骗局成功！拿走受害者，把计分标记往前移 2 格。用掉的筹码全部放回供应区。',
                   'Pero esta vez pagaste, ¡así que la estafa funciona! Toma la víctima y avanza tu marcador de puntos dos casillas. Todas las fichas que usaste vuelven al banco.'), 8.0,
        cam=[(0, CAM_RESV), (1.0, CAM_SCORE)], side=True)
wx, wy = WON
s.move('v0', 1.0, 2.0, arc=0.3, x=wx, y=wy, scale=0.8)
s.extra.append(('burst', (wx, wy - 330), T['pts'], 1.9, 4.0))
tpk = max(2.4, s.when(tr('move your point', '把计分标记', 'avanza tu'), -0.1)); h2 = mat_hole('you', 2)
s.move('peg:you', tpk, tpk + 0.9, arc=0.5, x=h2[0], y=h2[1]); s.mark('circle', (h2, 46), tpk + 0.8, E)
tch = max(tpk + 1.2, s.when(tr('All the chips', '用掉的筹码', 'Todas las fichas'), -0.2))
for nm, t in [('m:flattery2', 'flattery'), ('m:falseIdentity', 'falseIdentity'), ('o:top:falseIdentity', 'falseIdentity')]:
    x, y = chip_well(t); s.move(nm, tch, tch + 0.8, arc=0.22, x=x, y=y, scale=1.0, alpha=0.0)
s.mark('rect', (bxy(440, 920), bxy(1530, 1420)), tch + 0.2, E)

# ---- two more rules
chapter('rules')
s = nxt('rules', tr('After defending, the defender draws two new Defense Cards and keeps one.', '防御过的玩家再抽 2 张新的防御牌，留下 1 张。', 'Después de defender, quien defendió saca dos cartas de defensa nuevas y se queda con una.'), 6.4,
        cam=[(0, CAM_TOP)])
s.move('df1:top', 0.4, 1.4, arc=0.25, x=DISCARD[0] - 10, y=DISCARD[1] - 12, scale=1.0, rot=-3)
tdx, tdy = mat_defense2('top', 0)
DR = [bxy(1450 + k * 400, 700) for k in range(2)]
for k, nm in enumerate(['dr1', 'dr2']):
    s.add(nm, Item('back-defense', DECK[0], DECK[1], z=9), 1.6 + k * 0.3); s.move(nm, 1.7 + k * 0.3, 2.5 + k * 0.3, arc=0.25, x=DR[k][0], y=DR[k][1], scale=1.3, lift=0.35)
s.extra.append(('tag', (DR[0][0], DR[0][1] - 300), T['keep'], 3.0, 4.6, (0, 158, 115))); s.extra.append(('tag', (DR[1][0], DR[1][1] - 300), T['backdeck'], 3.0, 4.6, NAVY))
s.move('dr1', 4.4, 5.3, arc=0.3, x=tdx, y=tdy, scale=MS, rot=DEF_ROT('top', 0), lift=0.0)
s.move('dr2', 4.6, 5.5, arc=0.3, x=DECK[0], y=DECK[1], scale=1.0, lift=0.0)
s.mark('rect', mat_rect('top', *SLOT_D), 5.4, E)
s = nxt('rules', tr('At the end of your turn, you can’t have more than ten chips. And when a pile runs out, nobody can take that chip.',
                    '回合结束时，手上最多只能有 10 枚筹码。某种筹码拿光了，就谁也不能再拿。', 'Al final de tu turno, no puedes tener más de diez fichas. Y cuando un montón se acaba, nadie puede tomar esa ficha.'), 7.0,
        cam=[(0, CAM_TOP), (1.0, CAM_PLAY)])
s.mark('rect', mat_rect('you', *WELLS_R), 1.2, 4.0, label=T['max10'])
ex, ey = chip_well('scarcity'); te = max(3.8, s.when(tr('when a pile', '某种筹码', 'cuando un'), 0.2))
s.move('s:scarcity', te, te + 0.6, alpha=0.0)
s.extra.append(('cross', (ex, ey), te + 0.8, E)); s.extra.append(('tag', (ex, ey - 200), T['empty'], te + 1.0, E, (214, 69, 52)))

# ---- win
chapter('win')
s = nxt('win', tr('Keep scamming, and the first player to reach ten points wins, right away!', '继续行骗，最先拿到 10 分的玩家立刻获胜！', 'Sigue estafando: ¡el primer jugador que llega a diez puntos gana en ese mismo momento!'), 6.4,
        cam=[(0, CAM_PLAY), (1.0, CAM_WIN)])
for k, (card, hole) in enumerate([('hustling-hippo', 5), ('sweet-seal', 8), ('builder-beaver', 10)]):   # 2 points so far, then 3 + 3 + 2
    t0 = 0.9 + k * 0.85; s.add('w%d' % k, Item(card, wx + 60 + k * 50, wy - 400, z=7 + k, scale=0.8), t0); s.move('w%d' % k, t0, t0 + 0.6, arc=0.2, y=wy + 30 + k * 25, x=wx + 30 + k * 25, rot=-4 + k * 4)
    h = mat_hole('you', hole); s.move('peg:you', t0 + 0.6, t0 + 1.2, arc=0.5, x=h[0], y=h[1])
s.mark('circle', (mat_hole('you', 10), 46), 3.9, E)
s.extra.append(('burst', (wx, wy - 330), T['win'], 3.9, E))
scene('win', None, 5.2, kind='end', say=tr('Now it’s your turn! Get the free Print and Play kit on our website.', '现在轮到你了！去我们的网站下载免费的打印版吧。', '¡Ahora te toca a ti! Consigue gratis el kit Imprime y juega en nuestro sitio web.'))

# ------------------------------------------------------------------ drawing
starts, t0 = [], 0.0
for sc_ in SC: starts.append(t0); t0 += sc_.dur - FADE
TOTAL = t0 + FADE

F_CAP = font('bold', 46 if LANG != 'zh' else 48); F_BADGE = font('display', 34 if LANG != 'zh' else 34); F_TAG = font('bold', 34 if LANG != 'zh' else 34)
F_TICK = font('bold', 30); F_CHECK = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 30) if os.path.exists('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf') else F_CAP
F_SIDE = font('bold', 40 if LANG != 'zh' else 42); F_OPT = font('bold', 30); F_LET = latin('display', 44); F_LET2 = latin('display', 38)
F_BUB = font('bold', 40 if LANG != 'zh' else 42); F_CHAP = font('display', 128 if LANG != 'zh' else 120); F_TITLE = latin('display', 230); F_SUB = font('bold', 46); F_PILL = font('bold', 36); F_BIG = font('display', 84 if LANG != 'zh' else 80)

def wrap(d, text, f, maxw):
    if LANG == 'zh':
        lines, cur = [], ''
        for ch in text:
            if d.textlength(cur + ch, font=f) > maxw and cur and ch not in '，。、；：！？”’）》':
                lines.append(cur); cur = ch
            else: cur += ch
        if cur: lines.append(cur); return lines
    words, lines, cur = text.split(' '), [], ''
    for wd in words:
        t2 = (cur + ' ' + wd).strip()
        if d.textlength(t2, font=f) > maxw and cur: lines.append(cur); cur = wd
        else: cur = t2
    if cur: lines.append(cur)
    return lines

def rounded_box(img, box, r, fill, outline=None, width=0, shadow=True):
    x0, y0, x1, y1 = [int(v) for v in box]
    if x1 - x0 < 4 or y1 - y0 < 4: return   # nothing to draw yet (an effect on its first frame)
    if shadow:
        m = Image.new('L', (x1 - x0 + 80, y1 - y0 + 80), 0); ImageDraw.Draw(m).rounded_rectangle((40, 48, x1 - x0 + 40, y1 - y0 + 48), r, fill=120)
        img.paste((0, 0, 0), (x0 - 40, y0 - 40), m.filter(ImageFilter.GaussianBlur(14)))
    ov = Image.new('RGBA', (x1 - x0, y1 - y0), (0, 0, 0, 0)); ImageDraw.Draw(ov).rounded_rectangle((0, 0, x1 - x0 - 1, y1 - y0 - 1), r, fill=fill, outline=outline, width=width)
    img.paste(ov, (x0, y0), ov)

def caption(img, text, top=False, side=False):
    d = ImageDraw.Draw(img)
    if side:   # a panel on the right, for the wide shots of the whole table
        lines = wrap(d, text, F_SIDE, 450); lh = 56; bh = lh * len(lines) + 56; y0 = H / 2 - bh / 2 + 40
        if INSET['on']: y0 = max(y0, min(H - 30 - bh, 440))   # below the card shown in the corner
        rounded_box(img, (W - 540, y0, W - 30, y0 + bh), 26, NAVY + (240,))
        for i, ln in enumerate(lines): d.text((W - 285, y0 + 28 + lh * i + lh / 2), ln, font=F_SIDE, fill=CREAM, anchor='mm')
        return
    lines = wrap(d, text, F_CAP, 1480)
    lh = 62; bh = lh * len(lines) + 46; y0 = 70 if top else H - bh - 54
    rounded_box(img, (W / 2 - 800, y0, W / 2 + 800, y0 + bh), 24, NAVY + (238,))
    for i, ln in enumerate(lines): d.text((W / 2, y0 + 23 + lh * i + lh / 2), ln, font=F_CAP, fill=CREAM, anchor='mm')

def badge(img, chapter):
    d = ImageDraw.Draw(img); txt = CH[chapter]; w = d.textlength(txt, font=F_BADGE) + 56
    rounded_box(img, (40, 36, 40 + w, 100), 32, GOLD + (255,))
    d.text((40 + w / 2, 68), txt, font=F_BADGE, fill=NAVY, anchor='mm')

def tag(img, x, y, text, col, alpha=1.0, f=None):
    f = f or F_TAG; d = ImageDraw.Draw(img); w = d.textlength(text, font=f) + 44
    a = int(255 * alpha)
    rounded_box(img, (x - w / 2, y - 30, x + w / 2, y + 30), 30, col + (a,), shadow=alpha > 0.5)
    d.text((x, y), text, font=f, fill=CREAM if sum(col) < 450 else NAVY, anchor='mm')

def world_frame(sc_, t):
    cx, cy, cw = sc_.cam_at(t); s = W / cw; ch = cw * H / W
    x0, y0 = cx - cw / 2, cy - ch / 2
    # the table and the board, cropped and scaled
    box = (int(math.floor(x0)), int(math.floor(y0)), int(math.ceil(x0 + cw)), int(math.ceil(y0 + ch)))
    pad = Image.new('RGB', (box[2] - box[0], box[3] - box[1]), TABLE)
    pad.paste(WORLD.crop((max(0, box[0]), max(0, box[1]), min(WW, box[2]), min(WH, box[3]))), (max(0, -box[0]), max(0, -box[1])))
    img = pad.resize((int((box[2] - box[0]) * s), int((box[3] - box[1]) * s)), Image.BILINEAR)
    ox, oy = (box[0] - x0) * s, (box[1] - y0) * s
    canvas = Image.new('RGB', (W, H), TABLE); canvas.paste(img, (int(ox), int(oy)))
    def sp(x, y): return ((x - x0) * s, (y - y0) * s)
    st = sc_.at(t)
    for name, it in sorted(st.items(), key=lambda kv: (kv[1].z, kv[0])):
        if it.alpha <= 0.01: continue
        px = wsize(it.img) * it.scale * s * (1 + 0.12 * it.lift)
        spr = sprite(it.img, px, it.rot, it.flip)
        X, Y = sp(it.x, it.y)
        # a soft shadow, further away when the piece is lifted
        al = round(it.alpha, 1); blur = max(2, int(4 + 20 * it.lift))
        shd = shadow_of(it.img, px, it.rot, it.flip, blur, al)
        off = 6 + 40 * it.lift
        canvas.paste((30, 28, 26), (int(X - spr.width / 2 + off * 0.4 - blur), int(Y - spr.height / 2 + off - blur)), shd)
        for k in range(it.stack, 0, -1):   # a pile: the pieces underneath peek out
            canvas.paste(spr, (int(X - spr.width / 2 + k * 1.8 * s * 2.4), int(Y - spr.height / 2 + k * 2.8 * s * 2.4)), alpha_of(it.img, px, it.rot, it.flip, round(al * 0.8, 1)))
        canvas.paste(spr, (int(X - spr.width / 2), int(Y - spr.height / 2)), alpha_of(it.img, px, it.rot, it.flip, al))
    over = canvas.convert('RGBA')
    d = ImageDraw.Draw(over)
    pulse = 0.65 + 0.35 * math.sin(t * 5)
    for m in sc_.marks:
        if not (m['t0'] <= t <= m['t1']): continue
        k = min(1, (t - m['t0']) / 0.35, (m['t1'] - t) / 0.35)
        col = GOLD + (int(255 * k * pulse),)
        if m['kind'] == 'rect':
            (a0, b0), (a1, b1) = m['geo']; q0, q1 = sp(a0, b0), sp(a1, b1)   # corners in any order (a turned mat flips them)
            p0, p1 = (min(q0[0], q1[0]), min(q0[1], q1[1])), (max(q0[0], q1[0]), max(q0[1], q1[1]))
            d.rounded_rectangle((p0[0], p0[1], p1[0], p1[1]), 22, outline=col, width=7)
            lab_at = ((p0[0] + p1[0]) / 2, p0[1] - 40)
        else:
            (gx_, gy_), r = m['geo']; c = sp(gx_, gy_); rr = r * s
            d.ellipse((c[0] - rr, c[1] - rr, c[0] + rr, c[1] + rr), outline=col, width=7)
            lab_at = (c[0], c[1] - rr - 40)
        if m['label'] and k > 0.3: tag(over, lab_at[0], lab_at[1], m['label'], NAVY)
    for e in sc_.extra:
        kind = e[0]
        if kind == 'counter':
            _, (cx2, cy2), text, a0, a1 = e
            if a0 <= t <= a1: p = sp(cx2, cy2); tag(over, p[0], p[1], text, (196, 52, 46))
        elif kind == 'options' and t >= e[1]:
            n = len(T['opts']); pw = 354; step = pw + 14
            fo = F_OPT
            while max(d.textlength(txt, font=fo) for _, txt in T['opts']) > pw - 104: fo = font('bold', fo.size - 1)
            for i, (letter, txt) in enumerate(T['opts']):
                k = ease((t - e[1] - i * 0.25) / 0.4)
                if k <= 0: continue
                x = W / 2 + (i - (n - 1) / 2) * step; y = 170 - (1 - k) * 30
                rounded_box(over, (x - pw / 2, y - 44, x + pw / 2, y + 44), 44, CREAM + (int(250 * k),))
                dd = ImageDraw.Draw(over); dd.ellipse((x - pw / 2 + 10, y - 34, x - pw / 2 + 78, y + 34), fill=GOLD); dd.text((x - pw / 2 + 44, y), letter, font=F_LET, fill=NAVY, anchor='mm')
                dd.text((x + 39, y), txt, font=fo, fill=NAVY, anchor='mm')
        elif kind == 'optpill' and t >= e[2]:
            letter = e[1]; txt = dict(T['opts'])[letter]; dd = ImageDraw.Draw(over)
            w2 = dd.textlength(txt, font=F_TAG) + 140; x0b = W - 60 - w2
            rounded_box(over, (x0b, 36, W - 60, 104), 34, CREAM + (250,)); dd.ellipse((x0b + 10, 44, x0b + 62, 96), fill=GOLD)
            dd.text((x0b + 36, 70), letter, font=F_LET2, fill=NAVY, anchor='mm'); dd.text((x0b + 80 + (w2 - 90) / 2, 70), txt, font=F_TAG, fill=NAVY, anchor='mm')
        elif kind == 'clockwise' and t >= e[1]:
            k = ease((t - e[1]) / 1.6); c = sp(BCX, BCY); r1, r2 = 1580 * s, 1184 * s
            for j in range(4):
                a0 = math.radians(90 + j * 90 + 24); a1 = a0 + math.radians(42) * k
                pts = [(c[0] + r1 * math.cos(a0 + (a1 - a0) * q / 20), c[1] + r2 * math.sin(a0 + (a1 - a0) * q / 20)) for q in range(21)]
                d.line(pts, fill=GOLD + (255,), width=10)
                if k > 0.9:
                    ex, ey = pts[-1]; dx_, dy_ = pts[-1][0] - pts[-3][0], pts[-1][1] - pts[-3][1]; L = math.hypot(dx_, dy_) or 1; ux, uy = dx_ / L, dy_ / L
                    d.polygon([(ex + ux * 26, ey + uy * 26), (ex - uy * 18, ey + ux * 18), (ex + uy * 18, ey - ux * 18)], fill=GOLD + (255,))
            for seat in ['you', 'left', 'top', 'right']:
                p = sp(*mat_point(seat, MW / 2, MH / 2)); tag(over, p[0], p[1], SEAT_NAME[seat], NAVY)
        elif kind == 'first' and e[2] <= t < (e[3] if len(e) > 3 else 1e9):
            p = sp(*mat_point('you', -360, 520)); tag(over, p[0], p[1], '1 · ' + T['first'], GOLD, alpha=min(1, (t - e[2]) / 0.3, (e[3] - t) / 0.4) if len(e) > 3 else 1.0)
        elif kind == 'cross' and e[2] <= t <= e[3]:
            k = ease((t - e[2]) / 0.4); p = sp(*e[1]); r = 150 * s * k
            d.line((p[0] - r, p[1] - r * 1.3, p[0] + r, p[1] + r * 1.3), fill=(214, 69, 52, 235), width=18); d.line((p[0] + r, p[1] - r * 1.3, p[0] - r, p[1] + r * 1.3), fill=(214, 69, 52, 235), width=18)
        elif kind == 'stamp' and e[3] <= t <= e[4]:
            p = sp(*e[1]); tag(over, p[0], p[1], e[2], (214, 69, 52))
        elif kind == 'burst' and e[3] <= t <= e[4]:
            k = ease((t - e[3]) / 0.5); p = sp(*e[1]); dd = ImageDraw.Draw(over)
            for j in range(14):
                a = j / 14 * math.pi * 2; r0, r1 = 120 * k, 190 * k
                dd.line((p[0] + r0 * math.cos(a), p[1] + r0 * math.sin(a), p[0] + r1 * math.cos(a), p[1] + r1 * math.sin(a)), fill=GOLD + (255,), width=9)
            f = F_BIG; tw = dd.textlength(e[2], font=f)
            rounded_box(over, (p[0] - tw / 2 - 40, p[1] - 70 * k, p[0] + tw / 2 + 40, p[1] + 70 * k), 40, GOLD + (255,))
            if k > 0.6: dd.text(p, e[2], font=f, fill=NAVY, anchor='mm')
        elif kind == 'tag' and e[3] <= t <= e[4]:
            p = sp(*e[1]); tag(over, p[0], p[1], e[2], e[5])
        elif kind == 'inset' and e[2] <= t <= e[3]:
            inset(over, e[1], t - e[2], e[3] - t, e[4] if len(e) > 4 else [], e[5] if len(e) > 5 else [], compact=sc_.kw.get('side', False))
    for b in sc_.bubbles:
        if not (b['t0'] <= t <= b['t1']): continue
        k = ease(min((t - b['t0']) / 0.35, (b['t1'] - t) / 0.3)); p = sp(*b['at'])
        lines = wrap(d, b['text'], F_BUB, b['w'] - 70); bw = min(b['w'], max(d.textlength(l, font=F_BUB) for l in lines) + 80); bh = 56 * len(lines) + 46
        by0 = p[1] - bh - 50 if b['tail'] == 'down' else p[1] + 50
        bx0 = max(30, min(W - 30 - bw, p[0] - bw / 2 + b['dx']))
        rounded_box(over, (bx0, by0, bx0 + bw, by0 + bh), 30, CREAM + (int(252 * k),))
        dd = ImageDraw.Draw(over)
        tip = (p[0], p[1] - 14) if b['tail'] == 'down' else (p[0], p[1] + 14)
        base_y = by0 + bh - 2 if b['tail'] == 'down' else by0 + 2
        dd.polygon([(p[0] - 26, base_y), (p[0] + 26, base_y), tip], fill=CREAM + (int(252 * k),))
        for i, ln in enumerate(lines): dd.text((bx0 + bw / 2, by0 + 23 + 56 * i + 28), ln, font=F_BUB, fill=NAVY, anchor='mm')
    return over.convert('RGB')

INSET = {'on': False}
def inset(over, card, t, left, marks, ticks, compact=False):
    """The card in question, large, in the top right corner (a picture in picture). With a side caption it is
    smaller and sits above the caption, and its notes are left to the caption."""
    k = ease(min(t / 0.45, left / 0.35)); src = CARD[card]
    wpx = (420 if src.width > src.height else 230) if compact else (640 if src.width > src.height else 340)
    if compact: ticks = []; INSET['on'] = True
    c = src.resize((wpx, int(src.height * wpx / src.width)), Image.LANCZOS)
    x0, y0 = int(W - 60 - wpx + (1 - k) * 80), (40 if compact else 130)
    m = c.split()[3].point(lambda v: int(v * 0.45 * k)).filter(ImageFilter.GaussianBlur(16)); over.paste((20, 20, 26), (x0 + 10, y0 + 22), m)
    rounded_box(over, (x0 - 12, y0 - 12, x0 + wpx + 12, y0 + c.height + 12), 26, CREAM + (int(255 * k),), shadow=False)
    over.alpha_composite(c if k >= 1 else Image.blend(Image.new('RGBA', c.size, (0, 0, 0, 0)), c, k), (x0, y0))
    d = ImageDraw.Draw(over); pulse = 0.65 + 0.35 * math.sin(t * 5)
    for kind, geo, ts_, col in marks:
        if t < ts_: continue
        kk = min(1, (t - ts_) / 0.35) * k; cc = col + (int(255 * kk * pulse),)
        a, b, c2, d2 = geo; d.rounded_rectangle((x0 + a * wpx, y0 + b * c.height, x0 + c2 * wpx, y0 + d2 * c.height), 18, outline=cc, width=7)
    y = y0 + c.height + 30
    for ts_, text in ticks:
        if t < ts_: continue
        kk = min(1, (t - ts_) / 0.3) * k
        tw = d.textlength(text, font=F_TICK) + 96
        rounded_box(over, (W - 60 - tw, y, W - 60, y + 60), 30, (0, 158, 115, int(250 * kk)))
        d.ellipse((W - 60 - tw + 10, y + 10, W - 60 - tw + 50, y + 50), fill=CREAM); d.text((W - 60 - tw + 30, y + 31), '✓' if LANG != 'zh' else '✓', font=F_CHECK, fill=(0, 120, 90), anchor='mm')
        d.text((W - 60 - tw + 60 + (tw - 70) / 2, y + 30), text, font=F_TICK, fill=CREAM, anchor='mm'); y += 74

def ken_burns(img, a, b, k):
    (ax, ay, az), (bx2, by2, bz) = a, b
    x, y, z = lerp(ax, bx2, k), lerp(ay, by2, k), lerp(az, bz, k)
    iw, ih = img.size; cw = iw / z; chh = cw * H / W
    if chh > ih / z: chh = ih / z; cw = chh * W / H
    cx, cy = x * iw, y * ih
    x0 = max(0, min(iw - cw, cx - cw / 2)); y0 = max(0, min(ih - chh, cy - chh / 2))
    return img.crop((int(x0), int(y0), int(x0 + cw), int(y0 + chh))).resize((W, H), Image.LANCZOS)

BG = table_bg(W, H, 11)
def card_frame(sc_, t):
    img = BG.copy().convert('RGBA'); card = CARD[sc_.kw['card']]
    k = ease(t / 0.8); target_h = 660 if card.width > card.height else 820   # a Victim Card (landscape) stays clear of a three-line caption
    tall = card.width <= card.height * 1.02        # Defense and Scammer Cards: they sit higher, so a three-line caption never covers their bottom row
    if tall: target_h = 740 if card.width < card.height else 700
    s = target_h / card.height; cw, chh = int(card.width * s * (0.92 + 0.08 * k)), int(card.height * s * (0.92 + 0.08 * k))
    c = card.resize((cw, chh), Image.LANCZOS); x0 = int(W / 2 - cw / 2)
    y0 = int(H / 2 - chh / 2 - (130 if tall else 100))
    m = c.split()[3].point(lambda v: int(v * 0.4)).filter(ImageFilter.GaussianBlur(18)); img.paste((30, 28, 26), (x0 + 12, y0 + 26), m)
    img.alpha_composite(c, (x0, y0))
    d = ImageDraw.Draw(img); pulse = 0.65 + 0.35 * math.sin(t * 5)
    for kind, geo, ts_ in sc_.kw.get('marks', []):
        if t < ts_: continue
        kk = min(1, (t - ts_) / 0.35); col = GOLD + (int(255 * kk * pulse),)
        if kind == 'rect': a, b, c2, d2 = geo; d.rounded_rectangle((x0 + a * cw, y0 + b * chh, x0 + c2 * cw, y0 + d2 * chh), 22, outline=col, width=8)
        else: a, b, r = geo; d.ellipse((x0 + (a - r) * cw, y0 + b * chh - r * cw, x0 + (a + r) * cw, y0 + b * chh + r * cw), outline=col, width=8)
    return img.convert('RGB')

def cards_frame(sc_, t):
    img = BG.copy().convert('RGBA')
    items = sc_.kw['cards']; spots = [(560, 450, 640), (1110, 330, 220), (1300, 520, 220), (1440, 470, 380)]
    for i, (nm, (x, y, wpx)) in enumerate(zip(items, spots)):
        k = ease((t - 0.3 - i * 0.45) / 0.6)
        if k <= 0: continue
        src = SPRITES[nm]; s = wpx / src.width; im = src.resize((int(src.width * s), int(src.height * s)), Image.LANCZOS)
        if i == 3: im = im.rotate(-6, resample=Image.BICUBIC, expand=True)
        yy = int(y - im.height / 2 + (1 - k) * 60)
        m = im.split()[3].point(lambda v: int(v * 0.38 * k)).filter(ImageFilter.GaussianBlur(14)); img.paste((30, 28, 26), (int(x - im.width / 2) + 10, yy + 22), m)
        img.alpha_composite(im if k >= 1 else Image.blend(Image.new('RGBA', im.size, (0, 0, 0, 0)), im, k), (int(x - im.width / 2), yy))
    return img.convert('RGB')

# The opening: Lonely Lizard's two weak spots, the two chips that match them, and Verify Identity blocking one.
LIZ_ICONS = [('flattery', 0.3825, 0.7568), ('falseIdentity', 0.5769, 0.7568)]   # where the chips are drawn on the card
VI_ICONS = [('falseIdentity', 0.185), ('authority', 0.5), ('flattery', 0.815)]   # Verify Identity's three chips, at y 0.853
def put(img, src, cx, cy, w, alpha=1.0, shadow=0.38):
    im = src.resize((int(w), int(w * src.height / src.width)), Image.LANCZOS)
    if alpha < 1: im.putalpha(im.split()[3].point(lambda v: int(v * alpha)))
    x, y = int(cx - im.width / 2), int(cy - im.height / 2)
    if shadow: img.paste((30, 28, 26), (x + 10, y + 20), im.split()[3].point(lambda v: int(v * shadow)).filter(ImageFilter.GaussianBlur(14)))
    img.alpha_composite(im, (x, y))
def check(img, x, y, k):
    d = ImageDraw.Draw(img); r = 26 * k
    d.ellipse((x - r, y - r, x + r, y + r), fill=(0, 158, 115, 255), outline=CREAM + (255,), width=4)
    if k > 0.6: d.text((x, y + 1), '✓', font=F_CHECK, fill=CREAM, anchor='mm')
def match_frame(sc_, t):
    img = BG.copy().convert('RGBA'); d = ImageDraw.Draw(img); pulse = 0.65 + 0.35 * math.sin(t * 5)
    block = sc_.kw['phase'] == 'block'; L0 = sc_.kw.get('lead', 0.0); tc = t - L0   # the chips' timeline follows the voice
    if block: t = tc
    vic = CARD['lonely-lizard']; VWp = 900; VHp = VWp * vic.height / vic.width; vx0, vy0 = 150, 140
    k0 = 1.0 if block else ease((t - 0.2) / 0.6)
    put(img, vic, vx0 + VWp / 2, vy0 + VHp / 2 + (1 - k0) * 40, VWp, alpha=k0)
    icon = lambda fx, fy: (vx0 + fx * VWp, vy0 + fy * VHp)
    DC = 112                                     # a chip on the card, a little larger than the icon under it
    home = [(1400, 430), (1640, 430)]
    for i, (tac, fx, fy) in enumerate(LIZ_ICONS):
        tx, ty = icon(fx, fy)
        if block: x, y, w, kk = tx, ty, DC, 1.0
        else:
            ka = ease((tc - 0.8 - i * 0.2) / 0.5)
            if ka <= 0: continue
            t0 = 2.0 + i * 1.6; k = ease((tc - t0) / 0.9); hx, hy = home[i]
            x, y, w = lerp(hx, tx, k), lerp(hy, ty, k) - math.sin(math.pi * k) * 140, lerp(190, DC, k)
            if t0 - 0.5 <= tc < t0 + 0.9:             # the weak spot it is heading for lights up
                d.ellipse((tx - 68, ty - 68, tx + 68, ty + 68), outline=GOLD + (int(255 * pulse),), width=7)
            kk = ka
        put(img, CHIP[tac], x, y, w, alpha=kk)
        done = 1.0 if block else ease((tc - (2.9 + i * 1.6)) / 0.3)
        if block and i == 1 and t >= 3.6: done = 0   # the blocked chip loses its tick
        if done > 0:
            d.ellipse((tx - 66, ty - 66, tx + 66, ty + 66), outline=(0, 158, 115, 255), width=6); check(img, tx + 48, ty - 48, done)
    if not block:
        if 0.8 <= tc < 2.4: tag(img, 1520, 270, T['yours'], NAVY, alpha=min(1, (tc - 0.8) / 0.3))
        if tc >= 5.4: tag(img, 1520, 430, T['matched'], (0, 158, 115), alpha=min(1, (tc - 5.4) / 0.3))
        return img.convert('RGB')
    # a rival's Verify Identity card slides in; its False Identity chip is the one that matches the victim
    dc = CARD['verify-identity']; DWp = 430; DHp = DWp * dc.height / dc.width; dx0, dy0 = 1285, 110
    k1 = ease((t - 0.4) / 0.8)
    put(img, dc, dx0 + DWp / 2 + (1 - k1) * 500, dy0 + DHp / 2, DWp, alpha=k1)
    if k1 < 1: return img.convert('RGB')
    fx_, fy_ = dx0 + VI_ICONS[0][1] * DWp, dy0 + 0.853 * DHp; vx, vy = icon(LIZ_ICONS[1][1], LIZ_ICONS[1][2])
    if t >= 1.8:
        kk = min(1, (t - 1.8) / 0.3); col = GOLD + (int(255 * kk * pulse),)
        d.ellipse((fx_ - 52, fy_ - 52, fx_ + 52, fy_ + 52), outline=col, width=7)
        if t < 3.6: d.ellipse((vx - 74, vy - 74, vx + 74, vy + 74), outline=col, width=7)
    if t >= 2.4:   # the line from the Defense Card's chip to the victim's
        k = min(1, (t - 2.4) / 0.9); c1 = ((fx_ + vx) / 2, min(fy_, vy) - 260)
        pts = [((1 - u) ** 2 * fx_ + 2 * (1 - u) * u * c1[0] + u * u * vx, (1 - u) ** 2 * fy_ + 2 * (1 - u) * u * c1[1] + u * u * vy) for u in [k * q / 30 for q in range(31)]]
        pts = [p for p in pts if math.hypot(p[0] - fx_, p[1] - fy_) > 50 and math.hypot(p[0] - vx, p[1] - vy) > 80] or pts[:1]
        if len(pts) > 1:
            d.line(pts, fill=GOLD + (255,), width=9)
            if k >= 1:
                (ax, ay), (bx2, by2) = pts[-3], pts[-1]; L = math.hypot(bx2 - ax, by2 - ay) or 1; ux, uy = (bx2 - ax) / L, (by2 - ay) / L
                d.polygon([(bx2 + ux * 28, by2 + uy * 28), (bx2 - uy * 20, by2 + ux * 20), (bx2 + uy * 20, by2 - ux * 20)], fill=GOLD + (255,))
    if t >= 3.6:   # the False Identity chip is blocked
        k = ease((t - 3.6) / 0.4); r = 70 * k
        d.line((vx - r, vy - r, vx + r, vy + r), fill=RED + (240,), width=16); d.line((vx + r, vy - r, vx - r, vy + r), fill=RED + (240,), width=16)
        if k > 0.5: tag(img, vx + 225, vy + 20, T['blocked'], RED)   # to the right, clear of the card's text and the arrow
    return img.convert('RGB')

def chapter_frame(sc_, t):
    """A chapter's title card: the words alone, so you know what comes next."""
    img = Image.new('RGB', (W, H), NAVY); d = ImageDraw.Draw(img)
    for x in range(0, W, 36):
        for y in range(0, H, 36): d.ellipse((x - 1.5, y - 1.5, x + 1.5, y + 1.5), fill=(48, 61, 86))
    txt, f = CH[sc_.chapter], F_CHAP
    while d.textlength(txt, font=f) > W - 260: f = font('display', f.size - 4)
    k = ease(t / 0.6); y = H / 2 - 20 + (1 - k) * 26
    # the Chinese font has no bold weight: a stroke in the same colour thickens it to match the Latin titles
    d.text((W / 2, y), txt, font=f, fill=CREAM, anchor='mm', stroke_width=4 if LANG == 'zh' else 0, stroke_fill=CREAM)
    bw = 220 * ease((t - 0.25) / 0.6)
    if bw > 2: d.rounded_rectangle((W / 2 - bw / 2, y + f.size * 0.62, W / 2 + bw / 2, y + f.size * 0.62 + 12), 6, fill=GOLD)
    return img

PHOTO = {'matcut': MATS['you'], 'peg': REN['peg'], 'mat3d': REN['mat3d']}
_pcache = {}
def photo_frame(sc_, t):
    """The Player Mat and the point tracker, from their renders: big, on the table, with highlights."""
    img = BG.copy().convert('RGBA'); placed = []; pulse = 0.65 + 0.35 * math.sin(t * 5)
    for ph in sc_.kw['photos']:
        src = PHOTO[ph['img']]; s = ph['h'] / src.height if 'h' in ph else ph['w'] / src.width
        w2, h2 = int(src.width * s), int(src.height * s); k = ease((t - ph['t0']) / 0.6)
        x0, y0 = int(ph['cx'] - w2 / 2), int(ph['cy'] - h2 / 2 + (1 - k) * 40); placed.append((x0, y0, s))
        if k <= 0: continue
        key = (ph['img'], w2, h2, bool(ph.get('frame')))
        if key not in _pcache:
            im = src.convert('RGBA').resize((w2, h2), Image.LANCZOS)
            if ph.get('frame'):   # a print with rounded corners on a cream mount
                m = Image.new('L', im.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w2 - 1, h2 - 1), 26, fill=255); im.putalpha(m)
                mount = Image.new('RGBA', (w2 + 24, h2 + 24), (0, 0, 0, 0)); ImageDraw.Draw(mount).rounded_rectangle((0, 0, w2 + 23, h2 + 23), 36, fill=CREAM + (255,))
                mount.alpha_composite(im, (12, 12)); im = mount
            _pcache[key] = (im, im.split()[3].point(lambda v: int(v * 0.4)).filter(ImageFilter.GaussianBlur(16)))
        im, shd = _pcache[key]; off = 12 if ph.get('frame') else 0
        img.paste((30, 28, 26), (x0 - off + 12, y0 - off + 24), shd.point(lambda v: int(v * k)) if k < 1 else shd)
        img.alpha_composite(im if k >= 1 else Image.blend(Image.new('RGBA', im.size, (0, 0, 0, 0)), im, k), (x0 - off, y0 - off))
    d = ImageDraw.Draw(img)
    for pi, kind, geo, t0, t1, label in sc_.kw.get('pmarks', []):
        if not (t0 <= t <= t1): continue
        x0, y0, s = placed[pi]; kk = max(0.0, min(1, (t - t0) / 0.35, (t1 - t) / 0.35)); col = GOLD + (int(255 * kk * pulse),)
        if kind == 'rect':
            (a, b), (c2, d2) = geo; box = (x0 + a * s, y0 + b * s, x0 + c2 * s, y0 + d2 * s)
            d.rounded_rectangle(box, 22, outline=col, width=8); lab = ((box[0] + box[2]) / 2, box[1] - 40 if box[1] > 120 else box[3] + 40)
        else:
            cx, cy, r = geo; c = (x0 + cx * s, y0 + cy * s); rr = r * s * 1.0 + 10
            d.ellipse((c[0] - rr, c[1] - rr, c[0] + rr, c[1] + rr), outline=col, width=8); lab = (c[0], c[1] - rr - 40)
        if label and kk > 0.3: tag(img, lab[0], lab[1], label, NAVY)
    return img.convert('RGB')

def title_frame(t, end=False):
    img = Image.new('RGB', (W, H), NAVY); d = ImageDraw.Draw(img)
    for x in range(0, W, 36):
        for y in range(0, H, 36): d.ellipse((x - 1.5, y - 1.5, x + 1.5, y + 1.5), fill=(48, 61, 86))
    k = ease(t / 0.9)
    if not end:
        d.text((W / 2, 200), T['how'], font=font('bold', 40), fill=GOLD, anchor='mm')
        d.text((W / 2, 400 - (1 - k) * 30), T['title'], font=F_TITLE, fill=CREAM, anchor='mm')
        d.text((W / 2, 570), T['tag'], font=F_SUB, fill=(214, 220, 232), anchor='mm')
        x = W / 2 - sum(d.textlength(m, font=F_PILL) + 70 for m in T['meta']) / 2
        for m in T['meta']:
            w2 = d.textlength(m, font=F_PILL) + 50
            d.rounded_rectangle((x, 640, x + w2, 704), 32, fill=CREAM); d.text((x + w2 / 2, 672), m, font=F_PILL, fill=NAVY, anchor='mm'); x += w2 + 20
        faces = SCAMMER_IDS
        for i, f in enumerate(faces):
            kk = ease((t - 0.4 - i * 0.12) / 0.5)
            if kk <= 0: continue
            art = Image.open(os.path.join(SITE, 'assets', 'img', 'scammers', f + '.webp')).convert('RGBA').resize((150, 150), Image.LANCZOS)
            av = Image.new('RGBA', (150, 150), (51, 65, 92, 255)); av.alpha_composite(art)
            m = Image.new('L', (150, 150), 0); ImageDraw.Draw(m).ellipse((0, 0, 149, 149), fill=int(255 * kk))
            x2 = int(W / 2 - 3 * 190 + i * 190 + 20); y2 = int(800 + (1 - kk) * 30); img.paste(av.convert('RGB'), (x2, y2), m)
    else:
        d.text((W / 2, 330 - (1 - k) * 30), T['end1'], font=latin('display', 170) if LANG != 'zh' else font('display', 150), fill=CREAM, anchor='mm')
        d.text((W / 2, 520), T['end2'], font=font('bold', 72), fill=GOLD, anchor='mm')
        d.text((W / 2, 630), T['end3'], font=F_SUB, fill=(214, 220, 232), anchor='mm')
        d.text((W / 2, 760), T['tag'], font=font('bold', 44), fill=CREAM, anchor='mm')
    return img

def render_scene(i, t):
    sc_ = SC[i]
    if sc_.kind == 'title': return title_frame(t)
    if sc_.kind == 'end': return title_frame(t, end=True)
    if sc_.kind == 'chapter': return chapter_frame(sc_, t)
    if sc_.kind == 'render': img = ken_burns(REN[sc_.kw['render']], sc_.kw['kb'][0], sc_.kw['kb'][1], t / sc_.dur)
    elif sc_.kind == 'card': img = card_frame(sc_, t)
    elif sc_.kind == 'cards': img = cards_frame(sc_, t)
    elif sc_.kind == 'match': img = match_frame(sc_, t)
    elif sc_.kind == 'photo': img = photo_frame(sc_, t)
    else: img = world_frame(sc_, t)
    img = img.convert('RGBA')
    badge(img, sc_.chapter)
    if sc_.cap: caption(img, sc_.cap, top=sc_.kw.get('top', False), side=sc_.kw.get('side', False))
    INSET['on'] = False
    return img.convert('RGB')

# ------------------------------------------------------------------ sound
def voice_track(seconds, sr=44100):
    """The voice-over lines placed in time, and how loud the music may be under them (ducking)."""
    n = int(sr * seconds); v = np.zeros(n)
    for i, sc_ in enumerate(SC):
        if sc_.say not in VOICE: continue
        with wave.open(os.path.join(VOICE_DIR, LANG, VOICE[sc_.say]['file'])) as w:
            a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768; r = w.getframerate()
        if r != sr: a = np.interp(np.arange(int(len(a) * sr / r)) * r / sr, np.arange(len(a)), a)
        j0 = int((starts[i] + sc_.va) * sr); j1 = min(n, j0 + len(a)); v[j0:j1] += a[:j1 - j0]
    pk = np.abs(v).max() or 1; v = v / pk * 0.89
    talk = smooth((np.abs(v) > 0.02).astype(float), int(0.35 * sr)) > 0.02
    duck = smooth(np.where(talk, 0.38, 1.0), int(0.25 * sr))
    return v, duck

def smooth(x, k):
    """A centred moving average of width k (running sums: np.convolve with a long window is far too slow here)."""
    c = np.concatenate(([0.0], np.cumsum(np.pad(x, (k // 2, k - 1 - k // 2), mode='edge'))))
    return (c[k:] - c[:-k]) / k

def music(path, seconds, events, voice=None):
    sr = 44100; n = int(sr * seconds); t = np.arange(n) / sr; out = np.zeros(n)
    bpm = 90; beat = 60 / bpm; bar = beat * 4
    chords = [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]]   # Cmaj7 Am7 Fmaj7 G7: bright, light
    hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    for b in range(int(seconds / (bar * 2)) + 1):
        ch = chords[b % 4]; s0 = b * bar * 2; L = bar * 2
        i0, i1 = int(s0 * sr), min(n, int((s0 + L + 0.6) * sr))
        if i0 >= n: break
        tt = t[i0:i1] - s0; env = np.minimum(1, tt / 0.7) * np.exp(-np.maximum(0, tt - L) * 3)
        for m in ch:
            f = hz(m); out[i0:i1] += 0.04 * env * (np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(2 * np.pi * f * 2 * tt + 0.3))
        out[i0:i1] += 0.06 * env * np.sin(2 * np.pi * hz(ch[0] - 24) * tt)
        for k in range(16):   # a light marimba line
            s = s0 + k * beat / 2; j0, j1 = int(s * sr), min(n, int((s + 0.5) * sr))
            if j0 >= n: break
            if k % 4 == 3: continue
            tp = t[j0:j1] - s; f = hz(ch[(k * 3) % 4] + 12 + (12 if k % 8 == 5 else 0))
            out[j0:j1] += 0.03 * np.exp(-tp * 9) * (np.sin(2 * np.pi * f * tp) + 0.4 * np.sin(2 * np.pi * f * 4 * tp))
        for k in range(8):
            s = s0 + k * beat; j0, j1 = int(s * sr), min(n, int((s + 0.25) * sr))
            if j0 >= n: break
            tp = t[j0:j1] - s
            if k % 2 == 0: out[j0:j1] += 0.07 * np.exp(-tp * 20) * np.sin(2 * np.pi * (60 + 50 * np.exp(-tp * 30)) * tp)
            sh0 = int((s + beat / 2) * sr); sh1 = min(n, sh0 + int(0.04 * sr))
            if sh0 < n: out[sh0:sh1] += 0.01 * np.random.randn(sh1 - sh0) * np.exp(-np.arange(sh1 - sh0) / sr * 70)
    for s in events:   # a soft "clack" whenever a chip or card lands
        j0 = int(s * sr); j1 = min(n, j0 + int(0.05 * sr))
        if 0 <= j0 < n: tp = np.arange(j1 - j0) / sr; out[j0:j1] += 0.14 * np.exp(-tp * 120) * (np.sin(2 * np.pi * 2300 * tp) + 0.6 * np.random.randn(j1 - j0) * 0.3)
    fade = np.minimum(1, t / 1.5) * np.minimum(1, (seconds - t) / 3)
    out = np.tanh(out * fade * 1.6) * 0.5
    if voice is not None: v, duck = voice; out = np.tanh(out * duck + v[:n] * 0.95)
    st = np.stack([out, out * 0.97], axis=1)
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((st * 32767).astype(np.int16).tobytes())

def ts(sec, sep=','):
    ms = int(round(sec * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return '%02d:%02d:%02d%s%03d' % (h, m, s, sep, ms)

def subtitles():
    srt, vtt, k = [], ['WEBVTT', ''], 1
    for i, sc_ in enumerate(SC):
        if sc_.kind in ('title', 'end', 'chapter'): text = (sc_.say + (' ' + T['end2'] if sc_.kind == 'end' else '')).strip()
        else: text = sc_.cap + (' ' + sc_.kw['say_more'] if sc_.kw.get('say_more') else '')
        a, b = starts[i] + 0.2, starts[i] + sc_.dur - FADE
        srt += [str(k), ts(a) + ' --> ' + ts(b), text, '']; vtt += [ts(a, '.') + ' --> ' + ts(b, '.'), text, '']; k += 1
    base = os.path.join(OUT, 'scamboo-onboarding-' + LANG)
    open(base + '.srt', 'w').write('\n'.join(srt)); open(base + '.vtt', 'w').write('\n'.join(vtt))

def main():
    only = os.environ.get('ONLY')   # ONLY=12:3.5 writes one still (scene 12 at 3.5 s) for checking
    if only:
        i, tt = only.split(':'); render_scene(int(i), float(tt)).save(os.path.join(OUT, 'still-%s-%s.png' % (i, tt))); return
    lines = os.environ.get('LINES')   # LINES=file.json: write the voice-over lines for voice.py and stop
    if lines:
        json.dump([sc_.say for sc_ in SC if sc_.say], open(lines, 'w'), ensure_ascii=False, indent=1); print('lines', len([1 for sc_ in SC if sc_.say]), 'total %.1f s' % TOTAL); return
    events = [starts[i] + e for i, sc_ in enumerate(SC) for e in sc_.events if e < sc_.dur]
    base = os.path.join(OUT, 'scamboo-onboarding-' + LANG)
    wav_m = os.path.join(OUT, 'music.wav'); music(wav_m, TOTAL, events)
    wav_v = os.path.join(OUT, 'voice.wav')
    if VOICE: music(wav_v, TOTAL, events, voice=voice_track(TOTAL))
    mp4 = base + '.mp4'; pic = os.path.join(OUT, 'picture.mp4')
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '%dx%d' % (W, H), '-r', str(FPS), '-i', '-',
                           '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-pix_fmt', 'yuv420p', pic], stdin=subprocess.PIPE)
    frames = int(TOTAL * FPS)
    for f in range(frames):
        tm = f / FPS
        live = [i for i in range(len(SC)) if starts[i] <= tm < starts[i] + SC[i].dur]
        i = live[-1]; img = render_scene(i, tm - starts[i])
        if len(live) > 1:
            j = live[0]; img = Image.blend(render_scene(j, tm - starts[j]), img, ease((tm - starts[i]) / FADE))
        if f == int(2.4 * FPS): img.save(os.path.join(OUT, 'scamboo-onboarding-' + LANG + '-poster.jpg'), quality=88)
        ff.stdin.write(img.tobytes())
        if f % 300 == 0: print(LANG, 'frame', f, '/', frames, flush=True)
    ff.stdin.close(); ff.wait()
    # the voice-over version (the site's default) and the music-only version
    for out, wav in ([(mp4, wav_v)] if VOICE else []) + [(base + '-music.mp4' if VOICE else mp4, wav_m)]:
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', pic, '-i', wav, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-shortest', '-movflags', '+faststart', out], check=True)
    os.remove(pic)
    subtitles()
    json.dump([{'chapter': sc_.chapter, 'text': sc_.cap, 'say': sc_.say} for sc_ in SC if sc_.say], open(os.path.join(OUT, 'script.json'), 'w'), ensure_ascii=False, indent=1)
    print('done', mp4, '%.1f s' % TOTAL)

if __name__ == '__main__':
    main()
