"""Scamboo! — the onboarding video for the tabletop game (English or Chinese).

  python3 tools/video/tabletop.py en|zh

Everything on screen is a real part of the game: the 3D-printed board (its top view), the 3D-printed chips
(rendered top-down from chip3d.js), the printed cards (cropped from the print PDFs) and the renders of the
printed set. The table is seen from above; the camera moves between the board, the players' mats and the
cards while the rules sheet is acted out: set up, the four actions, the six steps of a scam, the key rules and
how to win. (There is no chip trading in Scamboo!.) Captions are part of the picture; a .vtt/.srt file with the same text is written too.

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
def tr(en, zh): return zh if LANG == 'zh' else en
T = {
 'title': 'Scamboo!', 'tag': tr('Think like a scammer. Learn to defend.', '像骗子一样思考，学会保护自己。'),
 'how': tr('HOW TO PLAY THE BOARD GAME', '桌游玩法'),
 'meta': [tr('3–4 players', '3–4 人'), tr('Ages 13+', '13 岁以上'), tr('First to 10 points wins', '先到 10 分获胜')],
 'end1': tr('Your turn!', '轮到你了！'), 'end2': 'scamboo.rachelzhao.com', 'end3': tr('Free Print & Play kit · Rules in English and Chinese', '免费打印版 · 中英文规则'),
 'pass': tr('Pass', '放过'), 'block': tr('“Verify Identity: I block False Identity.”', '“核实身份：我挡住冒充身份。”'), 'fails': tr('Defense fails', '防御失败'),
 'protect': tr('“Lizard video-calls the new ‘friend’ and sees he isn’t who he says he is.”', '“蜥蜴和这位新‘朋友’视频通话，发现他根本不是他自称的那个人。”'),
 'pts': tr('+2 POINTS', '+2 分'), 'you': tr('YOU', '你'), 'p': tr('PLAYER', '玩家'),
 'first': tr('GOES FIRST', '先开始'), 'visible': tr('Chips: everyone can see them', '筹码：大家都看得见'), 'hidden': tr('Defense Cards: hidden', '防御牌：保密'),
 'keep': tr('Keep', '留下'), 'discard': tr('Discard', '弃掉'), 'backdeck': tr('Back in the deck', '洗回牌堆'), 'max10': tr('No more than 10 chips', '最多 10 枚筹码'),
 'reserved': tr('Reserved', '已预约'), 'empty': tr('Empty: can’t take it', '拿光了：不能拿'),
 'score2': tr('Points: 2', '分数：2'), 'score10': tr('Points: 10', '分数：10'),
 'perm': tr('Permanent tactic', '永久骗术'), 'chip': tr('Collected chip', '收集的筹码'), 'extra': tr('1 more chip of the blocked tactic', '再付 1 枚被挡住的骗术'),
 'win': tr('10 POINTS!', '10 分！'),
 'pitch': tr('“I message Lonely Lizard pretending to be someone who’s lonely too (False Identity), and tell them they’re the most interesting person I’ve ever met (Flattery). They’re desperate for attention, so they believe every word!”',
             '“我给孤单蜥蜴发消息，假装自己也很孤单（冒充身份），还说对方是我见过最有趣的人（甜言蜜语）。对方太渴望被关注了，每句话都信！”'),
 'opts': [('A', tr('Collect 3 different', '拿 3 枚不同的')), ('B', tr('Collect 2 matching', '拿 2 枚相同的')), ('C', tr('Collect + Reserve', '收集 + 预约')),
          ('D', tr('Swap Defense', '换防御牌')), ('E', tr('Attempt a scam', '尝试行骗'))],
}

CH = {   # chapter badges
 'idea': tr('THE GAME', '游戏'), 'box': tr('WHAT’S IN THE BOX', '配件'), 'setup': tr('SET UP', '准备'), 'turn': tr('YOUR TURN', '你的回合'),
 'scam': tr('ATTEMPT A SCAM', '行骗'), 'rules': tr('KEY RULES', '重点规则'), 'win': tr('WIN', '获胜'),
}

# ------------------------------------------------------------------ art
def load(p): return Image.open(p).convert('RGBA')
CARD = {}
for f in os.listdir(os.path.join(ASSETS, 'cards')): CARD[f[:-4]] = load(os.path.join(ASSETS, 'cards', f))
CHIP = {}
for f in os.listdir(os.path.join(ASSETS, 'chips')): CHIP[f[:-4]] = load(os.path.join(ASSETS, 'chips', f))
REN = {k: Image.open(os.path.join(ASSETS, 'renders', f)).convert('RGB') for k, f in
       [('board', '01_A2_assembled.png'), ('chips', '06_chips_all_ten.png'), ('braille', '07_chip_macro_braille_notches.png')]}

# the board's top view, cut out along its frame
BOARD = load(os.path.join(ASSETS, 'board', 'board-top-view.png'))
bm = Image.new('L', BOARD.size, 0); ImageDraw.Draw(bm).rounded_rectangle((19, 44, 2379, 1611), 46, fill=255); BOARD.putalpha(bm)
BOARD = BOARD.crop((19, 44, 2380, 1612))            # 2361 × 1568, frame to frame
PX = 4.1                                            # board pixels per millimetre
def bxy(x, y): return (BX0 + x - 19, BY0 + y - 44)    # board top-view pixels → world

# ------------------------------------------------------------------ the world (the table seen from above, in board pixels)
WW, WH = 3760, 2860
BX0, BY0 = 700, 650                                  # where the board's frame starts
MAT_W, MAT_H = 1500, 490
MAT_C = {'you': (1880, 2290 + MAT_H / 2), 'top': (1880, 70 + MAT_H / 2), 'left': (150 + MAT_H / 2, 1434), 'right': (3610 - MAT_H / 2, 1434)}
MAT_ROT = {'you': 0, 'left': -90, 'top': 180, 'right': 90}   # PIL rotation (counter-clockwise degrees)
VICTIM_X = [165, 574, 984, 1393, 1802]
def victim_slot(i): return bxy(VICTIM_X[i] + 193, 310 + 141.5)
PILE = bxy(1554 + 193, 1018 + 141.5); DECK = bxy(1995 + 147.5, 963 + 194); DISCARD = bxy(110 + 147.5, 963 + 194)
CHIP_ORDER = ['authority', 'falseIdentity', 'fear', 'flattery', 'moneyReward', 'reciprocity', 'scarcity', 'secrecy', 'socialProof', 'urgency']
def chip_well(t): i = CHIP_ORDER.index(t); return bxy(554.5 + (i % 5) * 212.5, 1289.5 if i >= 5 else 1029.5)
VW, VH, DW, DH, SW = 88 * PX, 63 * PX, 57 * PX, 89 * PX, 70 * PX
CHIP_D = 40 * PX * 640 / 610                        # world size of a chip sprite (the sprite has a margin)
MS = MAT_W / 1808                                   # mat pixels → world (the mat follows the site's tray layout)

def mat_point(seat, x, y):
    """A point on a player's mat (mat pixels, x right, y toward the player) → world."""
    cx, cy = MAT_C[seat]; dx, dy = x * MS - MAT_W / 2, y * MS - MAT_H / 2
    if seat == 'you': return (cx + dx, cy + dy)
    if seat == 'top': return (cx - dx, cy - dy)
    if seat == 'left': return (cx - dy, cy + dx)
    return (cx + dy, cy - dx)
def mat_chip(seat, t): i = CHIP_ORDER.index(t); return mat_point(seat, 504.5 + (i % 5) * 213, 390 if i >= 5 else 150)
def mat_scammer(seat): return mat_point(seat, 205, 215)
def mat_defense(seat): return mat_point(seat, 1629, 250)
def won_spot(seat, k=0): return mat_point(seat, 1808 + 300 + k * 40, 245)

def draw_mat(frame_col):
    """A player's mat in the board's printed style (charcoal plate, blue frame, outlined wells, labels)."""
    s = 2; w, h = MAT_W * s, MAT_H * s
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, w - 1, h - 1), 34 * s, fill=frame_col + (255,))
    d.rounded_rectangle((22 * s, 22 * s, w - 22 * s, h - 22 * s), 14 * s, fill=(48, 48, 51, 255))
    for yy in range(22 * s, h - 22 * s, 6): d.line((22 * s, yy, w - 22 * s, yy), fill=(44, 44, 47, 255))
    def well(x, y, ww, hh, label):
        X, Y, WW2, HH = [v * MS * s for v in (x, y, ww, hh)]
        nr, ncx, ncy = 53 * MS * s, X + WW2 / 2, Y + HH - 14 * MS * s
        d.ellipse((ncx - nr - 6, ncy - nr - 6, ncx + nr + 6, ncy + nr + 6), outline=(196, 196, 198, 255), width=7)
        d.rounded_rectangle((X - 6, Y - 6, X + WW2 + 6, Y + HH + 6), 20 * s, outline=(196, 196, 198, 255), width=7)
        d.rounded_rectangle((X + 4, Y + 4, X + WW2 - 4, Y + HH - 4), 14 * s, fill=(38, 38, 41, 255))
        d.ellipse((ncx - nr + 4, ncy - nr + 4, ncx + nr - 4, ncy + nr - 4), fill=(38, 38, 41, 255))
        f = latin('display', int(24 * s * MS * 1.15))
        for i, ln in enumerate(label): d.text((X + WW2 / 2, Y + HH / 2 + (i - (len(label) - 1) / 2) * 34 * s * MS), ln, font=f, fill=(196, 196, 198, 255), anchor='mm')
    well(50, 70, 310, 310, ['SCAMMER', 'CARD']); well(1500, 60, 258, 380, ['DEFENSE', 'CARD'])
    # the chip wells are the board's own wells (icon and name inside)
    for t in CHIP_ORDER:
        i = CHIP_ORDER.index(t); bx, by = 554.5 + (i % 5) * 212.5, (1289.5 if i >= 5 else 1029.5)
        crop = BOARD.crop((int(bx - 19 - 104), int(by - 44 - 104), int(bx - 19 + 104), int(by - 44 + 134))).resize((int(208 * MS * s), int(238 * MS * s)), Image.LANCZOS)
        mx, my = (504.5 + (i % 5) * 213) * MS * s, (390 if i >= 5 else 150) * MS * s
        im.alpha_composite(crop, (int(mx - 104 * MS * s), int(my - 104 * MS * s)))
    return im.resize((MAT_W, MAT_H), Image.LANCZOS)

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
MATS = {'you': draw_mat((79, 134, 207)), 'top': draw_mat((204, 121, 167)), 'left': draw_mat((0, 158, 115)), 'right': draw_mat((230, 159, 0))}
SEAT_NAME = {'you': T['you'], 'left': T['p'] + ' 2', 'top': T['p'] + ' 3', 'right': T['p'] + ' 4'}

# ------------------------------------------------------------------ items and their sprites
SPRITES = {}
for k, im in CARD.items(): SPRITES[k] = im
for k, im in CHIP.items(): SPRITES['chip:' + k] = im
for k, im in MATS.items(): SPRITES['mat:' + k] = im
VICTIM_IDS = ['slow-snail', 'brainless-buffalo', 'rancid-raccoon', 'maniac-meerkat', 'lonely-lizard', 'paranoid-pigeon', 'amiable-alpaca', 'lush-llama', 'curious-capybara',
              'generous-giraffe', 'builder-beaver', 'reckless-rhino', 'overthinking-otter', 'diligent-duck', 'friendly-frog', 'nerdy-narwhal', 'snoopy-shark', 'obnoxious-owl']
DEFENSE_IDS = ['fact-check', 'verify-identity', 'slow-down', 'ask-a-friend', 'report-block', 'change-password', 'two-factor', 'block-card', 'refuse-otp', 'fraud-alert']
SCAMMER_IDS = ['yahooze', 'scamboo', 'sagi-sushi', 'officer-whang', 'confidence-man', 'perfect-lover-alex']
def wsize(img):
    if img in VICTIM_IDS or img == 'back-victim': return VW
    if img in DEFENSE_IDS or img == 'back-defense': return DW
    if img in SCAMMER_IDS or img == 'back-scammer': return SW
    if img.startswith('chip:'): return CHIP_D
    if img.startswith('mat:'): return MAT_W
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
        self.cam = cam or [(0, (1880, 1430, 3000))]
        self.anims, self.marks, self.bubbles, self.extra, self.events = [], [], [], [], []
        self.kw = kw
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
        self.marks.append(dict(kind=kind, geo=geo, t0=t0, t1=t1 if t1 is not None else self.dur, label=label)); return self
    def bubble(self, text, at, t0, t1=None, w=760, tail='down'):
        self.bubbles.append(dict(text=text, at=at, t0=t0, t1=t1 if t1 is not None else self.dur, w=w, tail=tail)); return self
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
                    a0 = a.setdefault('_from', {}).get(p)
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
    kw['state'] = SC[-1].end_state() if SC else {}
    return scene(*a, **kw)

# cameras (centre x, centre y, width) in world pixels
CAM_ALL = (1880, 1500, 5050); CAM_DEFS = (2400, 1450, 5300); CAM_WIDE = (2680, 1430, 5360); CAM_DEF = (1750, 1300, 4300); CAM_BOARD = (1880, 1500, 2700); CAM_PLAY = (1880, 2120, 2750)
CAM_VICT = (1880, 1180, 2100); CAM_CHIPS = (1650, 1700, 1700); CAM_MAT = (1700, 2420, 2000)
def cam_on(x, y, w): return (x, y, w)

# ------------------------------------------------------------------ the script
V5 = ['lonely-lizard', 'slow-snail', 'generous-giraffe', 'snoopy-shark', 'diligent-duck']
SCAMMER_OF = {'you': 'sagi-sushi', 'left': 'yahooze', 'top': 'officer-whang', 'right': 'perfect-lover-alex'}
def mat_defense2(seat, k): return mat_point(seat, 1606 + k * 46, 238 + k * 24)   # two Defense Cards share the mat's Defense Card well
DROT = (-4, 5)
scene('idea', None, 4.6, kind='title')
scene('idea', tr('You’re a scammer. You know the tricks that make people trust a stranger, panic over a deadline, or click before they think.',
                 '你是一名骗子。你知道怎样让人轻信陌生人、在“最后期限”前慌了神，或者想都没想就点了链接。'), 7.0, kind='render', render='board', kb=((0.5, 0.5, 1.0), (0.52, 0.48, 1.12)))
scene('idea', tr('Collect scam tactics, target the victims most likely to fall for them, and pitch your scams out loud, all while blocking rivals before they cash in.',
                 '收集骗术，找最容易上当的受害者，大声说出你的骗局；同时在对手得手之前挡住他们。'), 7.2, kind='cards', cards=['lonely-lizard', 'chip:flattery', 'chip:falseIdentity', 'verify-identity'])
# what's in the box
scene('box', tr('Victim Cards (27): each shows the victim’s trait, their points and the chips needed to scam them. Each chip icon is one chip: two Fear icons mean you need 2 Fear chips.',
                '受害者卡（27 张）：每张都写着受害者的特点、分值和骗到他需要的筹码。一个筹码图标就是一枚筹码：两个“恐吓威胁”图标表示需要 2 枚恐吓威胁筹码。'), 8.4, kind='card', card='rancid-raccoon',
      marks=[('rect', (0.02, 0.57, 0.98, 0.93), 1.2), ('circle', (0.928, 0.095, 0.055), 3.0), ('rect', (0.455, 0.66, 0.70, 0.85), 5.0)])
scene('box', tr('Scam Tactic Chips (50): 5 of each of the 10 tactics. Collect them and spend them on scams, defenses and counter-defenses.',
                '骗术筹码（50 枚）：十种骗术，每种 5 枚。收集起来，用来行骗、防御和反制。'), 6.4, kind='render', render='chips', kb=((0.5, 0.5, 1.0), (0.5, 0.52, 1.1)))
scene('box', tr('Every chip has its name in raised letters and braille, and its own notches around the edge, so you can tell them apart by touch.',
                '每枚筹码上都有凸起的文字和盲文，边缘还有各自的刻口，用手一摸就能分辨。'), 6.6, kind='render', render='braille', kb=((0.42, 0.5, 1.0), (0.4, 0.52, 1.18)))
scene('box', tr('Scammer Cards (6): your scammer profile. Its tactics are permanent: use them in every scam. They are never spent.',
                '骗子牌（6 张）：你的骗子身份。牌上的骗术是永久的，每次行骗都能用，永远不会用掉。'), 6.8, kind='card', card='sagi-sushi', marks=[('rect', (0.03, 0.62, 0.97, 0.97), 1.4)])
scene('box', tr('Defense Cards (15): each lists 3 tactics it can block. Keep yours hidden.',
                '防御牌（15 张）：每张列出它能挡住的 3 种骗术。不要给别人看。'), 6.4, kind='card', card='verify-identity', marks=[('rect', (0.03, 0.725, 0.97, 0.975), 1.4)])
scene('box', tr('The main board holds the face-up victims, the Victim pile, the Defense deck and the chip supply. Each player also gets a Player Mat.',
                '主游戏板上放翻开的受害者、受害者牌堆、防御牌堆和筹码供应区；每位玩家还有一张玩家垫。'), 6.6, kind='table', cam=[(0, CAM_BOARD), (6.6, (1880, 1440, 2500))])

# set up (seven steps)
s = nxt('setup', tr('Set up 1–2 · Place the main board in the center. Shuffle the Victim Cards: put 5 face up on the board and the rest face down as the Victim pile.',
                    '准备 1–2 · 把主游戏板放在桌子中间。洗混受害者卡，翻开 5 张放在板上，其余背面朝上作为受害者牌堆。'), 7.8, cam=[(0, CAM_BOARD)])
s.add('pile', Item('back-victim', PILE[0], PILE[1], z=1, stack=4), 0.3)
for i, v in enumerate(V5):
    s.add('v%d' % i, Item('back-victim', PILE[0], PILE[1], z=2 + i), 1.0 + i * 0.75)
    x, y = victim_slot(i); s.move('v%d' % i, 1.1 + i * 0.75, 1.75 + i * 0.75, arc=0.25, x=x, y=y)
    s.move('v%d' % i, 2.0 + i * 0.75, 2.45 + i * 0.75, flipto=v)
s.mark('rect', (bxy(140, 290), bxy(2210, 640)), 1.0, 7.8); s.mark('rect', (bxy(1549, 1013), bxy(1945, 1310)), 0.3, 2.2)
s = nxt('setup', tr('Set up 3–4 · Sort the chips into their 10 piles on the board. Shuffle the Defense Cards and place the deck face down on the board.',
                    '准备 3–4 · 把筹码按十种骗术分好，放进板上的十个格子。洗混防御牌，背面朝上放在板上。'), 7.4,
        cam=[(0, CAM_BOARD), (1.0, (1880, 1650, 2300))])
for i, t in enumerate(CHIP_ORDER):
    x, y = chip_well(t); s.add('s:' + t, Item('chip:' + t, x, y - 160, z=3, stack=5), 0.6 + i * 0.22); s.move('s:' + t, 0.6 + i * 0.22, 1.05 + i * 0.22, y=y)
s.add('deck', Item('back-defense', DECK[0], DECK[1] - 160, z=2, stack=4), 3.2); s.move('deck', 3.2, 3.7, y=DECK[1])
s.mark('rect', (bxy(440, 920), bxy(1530, 1420)), 0.6, 3.0); s.mark('rect', (bxy(1990, 958), bxy(2295, 1360)), 3.4, 7.4)
s = nxt('setup', tr('Set up 5–6 · Give each player a Player Mat and 1 Scammer Card, face up on their mat. Then deal each player 2 Defense Cards. Keep them hidden.',
                    '准备 5–6 · 每位玩家拿一张玩家垫和一张骗子牌，骗子牌正面朝上放在垫上。再给每人发 2 张防御牌，不给别人看。'), 9.0,
        cam=[(0, (1880, 1650, 2300)), (1.0, CAM_WIDE)], side=True)
for j, seat in enumerate(['you', 'left', 'top', 'right']):
    x, y = MAT_C[seat]; ox = {'you': (0, 500), 'left': (-500, 0), 'top': (0, -500), 'right': (500, 0)}[seat]
    s.add('mat:' + seat, Item('mat:' + seat, x + ox[0], y + ox[1], rot=MAT_ROT[seat], z=0), 0.8 + j * 0.3); s.move('mat:' + seat, 0.8 + j * 0.3, 1.5 + j * 0.3, x=x, y=y)
    sx, sy = mat_scammer(seat)
    s.add('sc:' + seat, Item('back-scammer', 1880, 1434, rot=MAT_ROT[seat], z=4, scale=MS), 2.6 + j * 0.4); s.move('sc:' + seat, 2.6 + j * 0.4, 3.3 + j * 0.4, arc=0.3, x=sx, y=sy)
    s.move('sc:' + seat, 3.4 + j * 0.4, 3.9 + j * 0.4, flipto=SCAMMER_OF[seat])
    for k in range(2):
        dx, dy = mat_defense2(seat, k); nm = 'df%d:%s' % (k + 1, seat); t0 = 5.2 + j * 0.45 + k * 0.2
        s.add(nm, Item('back-defense', DECK[0], DECK[1], rot=MAT_ROT[seat], z=4 + k, scale=MS), t0)
        s.move(nm, t0, t0 + 0.7, arc=0.3, x=dx, y=dy, rot=MAT_ROT[seat] + DROT[k])
s = nxt('setup', tr('Visible chips, hidden cards: keep your chips where everyone can see them. Your Defense Cards stay hidden until you play them.',
                    '筹码公开，卡牌保密：你的筹码放在大家都看得见的地方；防御牌在打出之前不给别人看。'), 7.6, cam=[(0, CAM_WIDE), (1.0, CAM_MAT)])
for i, t in enumerate(['urgency', 'flattery']):
    x, y = mat_chip('you', t); s.add('ghost' + str(i), Item('chip:' + t, x, y, z=5, scale=MS, alpha=0.55), 1.4 + i * 0.3)
    s.move('ghost' + str(i), 6.4, 7.0, alpha=0.0)
s.mark('rect', (mat_point('you', 380, 30), mat_point('you', 1440, 560)), 1.4, 7.6, label=T['visible'])
s.mark('rect', (mat_point('you', 1470, 30), mat_point('you', 1790, 520)), 3.2, 7.6, label=T['hidden'])
s = nxt('setup', tr('Set up 7 · Start playing! The player who most recently received a scam message goes first. Play goes clockwise.', '准备 7 · 开始！最近一次收到诈骗信息的玩家先开始，按顺时针轮流。'), 7.0,
        cam=[(0, CAM_MAT), (1.0, CAM_WIDE)], side=True)
s.extra.append(('clockwise', 1.4)); s.extra.append(('first', 'you', 1.2))

# your turn (five actions)
s = nxt('turn', tr('On your turn, choose ONE action.', '轮到你时，五个动作选一个。'), 5.8, cam=[(0, CAM_WIDE), (1.2, CAM_PLAY)])
s.extra.append(('options', 0.6))
for seat, chips in [('left', ['fear', 'reciprocity', 'urgency']), ('top', ['falseIdentity', 'moneyReward', 'socialProof']), ('right', ['authority', 'secrecy'])]:
    for k, t in enumerate(chips):
        x, y = mat_chip(seat, t); s.add('o:%s:%s' % (seat, t), Item('chip:' + t, x, y, rot=MAT_ROT[seat], z=5, scale=MS), 0.2 + k * 0.1)
def take(s, t, t0, name, src=None):
    x, y = chip_well(t) if src is None else src; tx, ty = mat_chip('you', t)
    s.add(name, Item('chip:' + t, x, y, z=8), t0); s.move(name, t0 + 0.05, t0 + 0.75, arc=0.22, x=tx, y=ty, scale=MS)
s = nxt('turn', tr('A · Collect 3 different Scam Tactic Chips from the supply.', 'A · 从供应区拿 3 枚不同的骗术筹码。'), 6.4, cam=[(0, CAM_PLAY)])
for i, t in enumerate(['urgency', 'authority', 'scarcity']):
    s.mark('circle', (chip_well(t), 104), 0.6 + i * 0.5, 4.2); take(s, t, 1.6 + i * 0.5, 'm:' + t)
s.extra.append(('optpill', 'A', 0.2))
s = nxt('turn', tr('B · Collect 2 chips of the same tactic. You can only do this if at least 2 of that chip are in the supply.', 'B · 拿 2 枚同一种骗术的筹码。供应区里这种至少还有 2 枚时才可以。'), 6.0, cam=[(0, CAM_PLAY)])
s.mark('circle', (chip_well('flattery'), 104), 0.5, 3.6); take(s, 'flattery', 1.4, 'm:flattery'); take(s, 'flattery', 1.9, 'm:flattery2')
s.extra.append(('optpill', 'B', 0.2))
lx, ly = victim_slot(0)
RES = mat_point('you', -300, 300)                     # a reserved victim lies by your mat (the 3D-printed mat has no slot for it)
RS = 0.8
def res_rect(pad=14): return ((RES[0] - VW * RS / 2 - pad, RES[1] - VH * RS / 2 - pad), (RES[0] + VW * RS / 2 + pad, RES[1] + VH * RS / 2 + pad))
RES_TAG = (RES[0], RES[1] - VH * RS / 2 - 70)
CAM_RESV = (2100, 1750, 3800)                      # the board row and the reserved victim by your mat (caption on the side)
def reserved(s, a0, a1): s.extra.append(('counter', RES_TAG, T['reserved'], a0, a1))
s = nxt('turn', tr('C · Collect + Reserve: take 2 different chips instead of 3, and reserve 1 face-up victim. Place it by your Player Mat, then draw a new victim so 5 stay face up.',
                   'C · 收集 + 预约：只拿 2 枚不同的筹码（不是 3 枚），再预约一位翻开的受害者：把它放到你的玩家垫旁，再补一张新受害者，让 5 位一直翻开。'), 10.4,
        cam=[(0, CAM_PLAY), (0.6, CAM_RESV)], side=True)
s.mark('rect', ((lx - VW / 2 - 14, ly - VH / 2 - 14), (lx + VW / 2 + 14, ly + VH / 2 + 14)), 0.6, 3.0)
take(s, 'falseIdentity', 1.2, 'm:falseIdentity'); take(s, 'secrecy', 1.8, 'm:secrecy')
s.move('v0', 3.2, 4.2, arc=0.3, x=RES[0], y=RES[1], scale=RS)
reserved(s, 4.4, 10.4)
s.add('v5', Item('back-victim', PILE[0], PILE[1], z=6), 5.6); s.move('v5', 5.7, 6.5, arc=0.22, x=lx, y=ly); s.move('v5', 6.7, 7.2, flipto='reckless-rhino')
s.mark('rect', res_rect(), 4.4, 10.4)
s.extra.append(('optpill', 'C', 0.2))
s = nxt('turn', tr('Collect + Reserve is ONE action, so you can’t attempt a scam on the turn you reserve. Your reservation lasts until you attempt to scam that victim.',
                   '收集 + 预约算作一个动作，所以预约的那个回合不能行骗。预约一直有效，直到你对这位受害者行骗为止。'), 7.0, cam=[(0, CAM_RESV)], side=True)
reserved(s, 0, 7.0); s.mark('rect', res_rect(), 0, 7.0); s.extra.append(('optpill', 'C', 0))
s = nxt('turn', tr('D · Swap Defense: discard 1 of your Defense Cards. Draw 2, keep 1 and discard the other.', 'D · 换防御牌：弃掉 1 张你的防御牌，再抽 2 张，留下 1 张，另一张弃掉。'), 8.6,
        cam=[(0, CAM_RESV), (1.0, CAM_PLAY)])
s.extra.append(('optpill', 'D', 0.2)); reserved(s, 0, 8.6)
d1x, d1y = mat_defense2('you', 0)
s.mark('rect', (mat_point('you', 1470, 30), mat_point('you', 1790, 520)), 0.8, 2.0)
s.move('df1:you', 1.4, 2.4, arc=0.3, x=DISCARD[0], y=DISCARD[1], rot=0, scale=1.0)
s.mark('rect', (bxy(105, 958), bxy(410, 1360)), 2.0, 8.6)
for k, nm in enumerate(['sw1', 'sw2']):
    s.add(nm, Item('back-defense', DECK[0], DECK[1], z=9 + k), 2.8 + k * 0.3); s.move(nm, 2.9 + k * 0.3, 3.7 + k * 0.3, arc=0.25, x=2230 + k * 340, y=1990, scale=1.15, lift=0.3)
s.extra.append(('tag', (2230, 1720), T['keep'], 4.4, 6.4, (0, 158, 115))); s.extra.append(('tag', (2570, 1720), T['discard'], 4.4, 6.4, NAVY))
s.move('sw1', 6.0, 6.9, arc=0.3, x=d1x, y=d1y, scale=MS, rot=DROT[0], lift=0.0)
s.move('sw2', 6.3, 7.3, arc=0.3, x=DISCARD[0] + 14, y=DISCARD[1] + 10, scale=1.0, rot=3, lift=0.0)
s = nxt('turn', tr('E · Attempt a scam on one of the 5 face-up victims, or on your reserved victim.', 'E · 对 5 位翻开的受害者之一，或你预约的受害者行骗。'), 5.6,
        cam=[(0, CAM_PLAY), (0.8, CAM_RESV)], side=True)
s.mark('rect', (bxy(140, 290), bxy(2210, 640)), 0.8, 5.6); s.mark('rect', res_rect(), 1.6, 5.6)
s.extra.append(('optpill', 'E', 0.2)); reserved(s, 0, 5.6)

# attempt a scam (five steps)
LIZ_NEEDS = (0.02, 0.57, 0.98, 0.93)
CAM_RES = (RES[0] + 650, RES[1] - 180, 1700)
s = nxt('scam', tr('Step 1 · Choose a victim: one of the 5 face-up Victim Cards, or your reserved one.', '第 1 步 · 选一位受害者：5 张翻开的受害者卡之一，或你预约的那位。'), 5.6,
        cam=[(0, CAM_RESV), (1.2, CAM_RES)])
s.mark('rect', res_rect(), 0.4, 5.6)
reserved(s, 0, 5.6); s.extra.append(('inset', 'lonely-lizard', 1.6, 5.6))
s = nxt('scam', tr('Step 2 · Match the tactics: you need every tactic on the Victim Card, one chip per icon. Use your collected chips and your Scammer Card tactics: chips are spent, Scammer Card tactics never are.',
                   '第 2 步 · 凑齐骗术：卡上的每种骗术都要有，一个图标一枚筹码。收集的筹码和骗子牌上的骗术可以合起来用：筹码会用掉，骗子牌上的骗术永远不会。'), 10.0,
        cam=[(0, CAM_RES), (1.0, CAM_MAT)])
sx, sy = mat_scammer('you'); fx, fy = mat_chip('you', 'flattery')
s.mark('rect', ((sx - SW * MS / 2 - 12, sy + 0.08 * SW * MS), (sx + SW * MS / 2 + 12, sy + SW * MS / 2 + 12)), 2.4, 10.0, label=T['perm'])
s.mark('circle', ((fx, fy), 92), 4.6, 10.0, label=T['chip'])
s.move('m:flattery2', 6.6, 7.6, arc=0.3, x=RES[0] + 40, y=RES[1] + 20, scale=0.8)
reserved(s, 0, 10.0)
s.extra.append(('inset', 'lonely-lizard', 0, 10.0, [('rect', LIZ_NEEDS, 0.8, GOLD)],
                [(3.0, tr('False Identity · Scammer Card', '冒充身份 · 骗子牌')), (5.2, tr('Flattery · collected chip', '甜言蜜语 · 收集的筹码'))]))
CAM_TELL = (1640, 2330, 2000)
s = nxt('scam', tr('Step 3 · Tell your scam: a short story of who you pretend to be, what you say and why this victim falls for it. Use every tactic you spend. Just naming them isn’t enough. Sell it!',
                   '第 3 步 · 讲出你的骗局：用一个小故事说你假装成谁、说了什么、这位受害者为什么会上当，花的每种骗术都要用上。光念骗术名字可不够，要把它卖出去！'), 13.0,
        cam=[(0, CAM_MAT), (1.0, CAM_TELL)], side=True)
s.bubble(T['pitch'], mat_point('you', 300, 20), 1.2, 13.0, w=1160)
reserved(s, 0, 13.0)
s.extra.append(('inset', 'lonely-lizard', 0, 13.0, [('rect', LIZ_NEEDS, 0, (0, 158, 115))]))
DEFC = (RES[0] - 380, RES[1] - 20)                   # where the defender's card lands, by the reserved victim
DEFCHIP = (DEFC[0] - 230, DEFC[1] + 40)
VI_FALSE = (0.03, 0.775, 0.345, 0.975)               # False Identity on the Verify Identity card
s = nxt('scam', tr('Step 4 · Face the defense: starting on your left and going clockwise, each rival defends or passes.',
                   '第 4 步 · 面对防御：从你左边的玩家开始按顺时针，每位对手选择防御或放过。'), 5.6, cam=[(0, CAM_TELL), (1.0, CAM_DEFS)], side=True)
s.bubble(T['pass'], mat_point('left', 904, -30), 2.0, 5.6, w=300); reserved(s, 0, 5.6)
s = nxt('scam', tr('To defend, play 1 Defense Card and name a tactic that is on both your card and the Victim Card. Then pay 1 chip of that tactic.',
                   '防御时，打出 1 张防御牌，说出一种在你的防御牌和受害者卡上都有的骗术，再付 1 枚这种骗术的筹码。'), 9.4, cam=[(0, CAM_DEFS)], side=True)
s.move('df1:top', 0.6, 1.1, flipto='verify-identity'); s.move('df1:top', 1.2, 2.2, arc=0.3, x=DEFC[0], y=DEFC[1], rot=0, scale=0.9)
s.bubble(T['block'], mat_point('top', 904, -30), 1.0, 5.4, w=760)
s.move('o:top:falseIdentity', 4.6, 5.4, arc=0.25, x=DEFCHIP[0], y=DEFCHIP[1], rot=0, scale=0.8)
s.mark('rect', ((DEFCHIP[0] - 110, DEFC[1] - 200), (RES[0] + VW * RS / 2 + 20, RES[1] + VH * RS / 2 + 30)), 5.0, 9.4)
reserved(s, 0, 9.4)
s.extra.append(('inset', 'verify-identity', 1.6, 9.4, [('rect', VI_FALSE, 1.4, GOLD)]))
s = nxt('scam', tr('Then tell the table in one sentence how you protect the victim. Only ONE player may defend each scam. If every rival passes, the scam succeeds.',
                   '然后用一句话告诉大家你怎样保护这位受害者。每次行骗只能有一位玩家防御；所有对手都放过，骗局就成功。'), 9.0, cam=[(0, CAM_DEFS)], side=True)
s.bubble(T['protect'], mat_point('top', 904, -30), 0.6, 7.4, w=900)
reserved(s, 0, 9.0); s.extra.append(('inset', 'verify-identity', 0, 9.0, [('rect', VI_FALSE, 0, GOLD)]))
CAM_CTR = (1300, 2330, 2500)
s = nxt('scam', tr('Counter-defense: push through by paying 1 more chip of the blocked tactic. It must be a collected chip; Scammer Card tactics can’t pay it. Pay it: the scam succeeds. Can’t or won’t: it’s blocked.',
                   '反制：再付 1 枚被挡住的那种骗术的筹码，就能压过防御。必须是收集的筹码，骗子牌上的骗术不能拿来付。付了，骗局成功；付不起或不想付，骗局被挡住。'), 10.4,
        cam=[(0, CAM_DEFS), (1.0, CAM_CTR)])
fx, fy = mat_chip('you', 'falseIdentity')
s.mark('circle', ((fx, fy), 92), 1.2, 3.6, label=T['extra'])
s.move('m:falseIdentity', 2.6, 3.6, arc=0.3, x=RES[0] - 60, y=RES[1] + 60, scale=0.8)
s.extra.append(('cross', DEFC, 4.2, 10.4)); s.extra.append(('stamp', (DEFC[0], DEFC[1] - 230), T['fails'], 4.4, 10.4))
reserved(s, 0, 10.4)
wx, wy = won_spot('you'); SCORE = (wx, wy + VH * 0.8 / 2 + 70)
CAM_SCORE = (2500, 2130, 3000)                     # the chip supply and the scammed-victims spot (caption on the side)
s = nxt('scam', tr('Step 5 · Resolve. Success: put the victim in your scammed-victims spot, move your points up, and return every chip used, the counter-defense chip too. Blocked: no points, and the victim goes to the bottom of the pile.',
                   '第 5 步 · 结算。成功：把受害者放到你“已骗到”的位置，分数往上加，用掉的所有筹码（包括反制的那枚）都放回供应区。被挡住：不得分，受害者放到牌堆底部。'), 11.4,
        cam=[(0, CAM_CTR), (1.0, CAM_SCORE)], side=True)
s.move('v0', 1.0, 2.0, arc=0.3, x=wx, y=wy, scale=0.8)
s.extra.append(('burst', (wx - 260, wy - 250), T['pts'], 1.9, 4.8)); s.extra.append(('tag', SCORE, T['score2'], 2.4, 11.4, GOLD))
for nm, t in [('m:flattery2', 'flattery'), ('m:falseIdentity', 'falseIdentity'), ('o:top:falseIdentity', 'falseIdentity')]:
    x, y = chip_well(t); s.move(nm, 4.2, 5.0, arc=0.22, x=x, y=y, scale=1.0, alpha=0.0)
s.mark('rect', (bxy(440, 920), bxy(1530, 1420)), 4.4, 7.0)

# key rules
s = nxt('rules', tr('After playing a Defense Card, the defender discards it, draws 2, keeps 1 hidden and shuffles the other back into the deck, so they’re back to 2 Defense Cards.',
                    '打出防御牌之后，防御的玩家把它弃掉，再抽 2 张，留下 1 张（不给别人看），另一张洗回牌堆，这样手里又是 2 张防御牌。'), 10.0,
        cam=[(0, CAM_SCORE), (1.8, (2000, 1250, 3300)), (5.4, (2000, 1250, 3300)), (6.6, (1900, 1000, 3300))])
s.move('df1:top', 0.4, 1.4, arc=0.25, x=DISCARD[0] - 10, y=DISCARD[1] - 12, scale=1.0, rot=-3)
tdx, tdy = mat_defense2('top', 0)
for k, nm in enumerate(['dr1', 'dr2']):
    s.add(nm, Item('back-defense', DECK[0], DECK[1], z=9), 2.2 + k * 0.4); s.move(nm, 2.3 + k * 0.4, 3.1 + k * 0.4, arc=0.25, x=2330 + k * 380, y=1300, scale=1.3, lift=0.35)
s.extra.append(('tag', (2330, 1020), T['keep'], 4.0, 6.4, (0, 158, 115))); s.extra.append(('tag', (2710, 1020), T['backdeck'], 4.0, 6.4, NAVY))
s.move('dr1', 6.0, 7.0, arc=0.3, x=tdx, y=tdy, scale=MS, rot=180 + DROT[0], lift=0.0)
s.move('dr2', 6.3, 7.3, arc=0.3, x=DECK[0], y=DECK[1], scale=1.0, lift=0.0)
s.mark('rect', (mat_point('top', 1470, 30), mat_point('top', 1790, 520)), 7.2, 10.0)
gx, gy = victim_slot(2)
s = nxt('rules', tr('Reservations: only you may scam your reserved victim, but rivals can still defend. It lasts until you attempt to scam that victim. Win or lose, it then ends.',
                    '预约：只有你能对你预约的受害者行骗，但对手照样可以防御。预约一直有效，直到你对这位受害者行骗；无论成败，预约随后结束。'), 9.6,
        cam=[(0, (1900, 1000, 3300)), (1.0, CAM_RESV)], side=True)
s.mark('rect', ((gx - VW / 2 - 14, gy - VH / 2 - 14), (gx + VW / 2 + 14, gy + VH / 2 + 14)), 0.8, 2.6)
s.move('v2', 2.4, 3.4, arc=0.3, x=RES[0], y=RES[1], scale=RS)
s.add('v6', Item('back-victim', PILE[0], PILE[1], z=6), 4.6); s.move('v6', 4.7, 5.5, arc=0.22, x=gx, y=gy); s.move('v6', 5.7, 6.2, flipto='nerdy-narwhal')
reserved(s, 3.6, 9.6); s.mark('rect', res_rect(), 3.6, 9.6)
hx, hy = victim_slot(3)
s = nxt('rules', tr('You may have only one reserved victim. Reserve a new one, and your old one goes to the bottom of the Victim pile.',
                    '一次只能预约一位受害者。预约新的一位时，原来那位放到受害者牌堆底部。'), 9.0, cam=[(0, CAM_RESV)], side=True)
s.mark('rect', ((hx - VW / 2 - 14, hy - VH / 2 - 14), (hx + VW / 2 + 14, hy + VH / 2 + 14)), 0.6, 2.4)
s.move('v2', 2.2, 3.4, arc=0.3, x=PILE[0], y=PILE[1], scale=1.0); s.move('v2', 2.4, 3.0, flipto='back-victim')
s.mark('rect', (bxy(1549, 1013), bxy(1945, 1310)), 3.2, 5.0)
s.move('v3', 4.0, 5.0, arc=0.3, x=RES[0], y=RES[1], scale=RS)
s.add('v7', Item('back-victim', PILE[0], PILE[1], z=6), 5.6); s.move('v7', 5.7, 6.5, arc=0.22, x=hx, y=hy); s.move('v7', 6.7, 7.2, flipto='overthinking-otter')
reserved(s, 0, 2.2); reserved(s, 5.2, 9.0); s.mark('rect', res_rect(), 5.2, 9.0)
s = nxt('rules', tr('Chip limit: at the end of your turn, hold no more than 10 chips and return extras of your choice. Scammer Card tactics don’t count. Empty pile? Then you can’t take that chip.',
                    '筹码上限：回合结束时最多持有 10 枚筹码，多出来的自选退回供应区；骗子牌上的骗术不算在内。某种筹码拿光了？那就不能拿这种。'), 10.0,
        cam=[(0, CAM_RESV), (1.0, CAM_PLAY)])
s.mark('rect', (mat_point('you', 380, 30), mat_point('you', 1440, 560)), 1.2, 10.0, label=T['max10'])
s.mark('rect', ((sx - SW * MS / 2 - 12, sy - SW * MS / 2 - 12), (sx + SW * MS / 2 + 12, sy + SW * MS / 2 + 12)), 3.4, 10.0)
ex, ey = chip_well('scarcity')
s.move('s:scarcity', 5.6, 6.2, alpha=0.0)
s.extra.append(('cross', (ex, ey), 6.4, 10.0)); s.extra.append(('tag', (ex, ey - 200), T['empty'], 6.6, 10.0, (214, 69, 52)))

# win
s = nxt('win', tr('The game ends the moment someone reaches 10 points: that player wins immediately. Reservations don’t delay a win.',
                  '有人一达到 10 分，游戏就立刻结束，这位玩家获胜。预约不会推迟胜利。'), 7.6, cam=[(0, CAM_PLAY), (1.0, (wx - 200, wy + 60, 1700))])
for k, card in enumerate(['brainless-buffalo', 'builder-beaver']):
    s.add('w%d' % k, Item(card, wx + 60 + k * 60, wy - 400, z=7 + k, scale=0.8), 0.8 + k * 0.6); s.move('w%d' % k, 0.8 + k * 0.6, 1.5 + k * 0.6, arc=0.2, y=wy + 30 + k * 30, x=wx + 30 + k * 30, rot=-4 + k * 5)
s.extra.append(('tag', SCORE, T['score2'], 0, 2.1, GOLD)); s.extra.append(('tag', (SCORE[0] + 60, SCORE[1] + 60), T['score10'], 2.1, 7.6, GOLD))
s.extra.append(('burst', (wx, wy - 240), T['win'], 2.6, 7.6))
scene('win', None, 5.2, kind='end')

# ------------------------------------------------------------------ drawing
starts, t0 = [], 0.0
for sc_ in SC: starts.append(t0); t0 += sc_.dur - FADE
TOTAL = t0 + FADE

F_CAP = font('bold', 46 if LANG == 'en' else 48); F_BADGE = font('display', 34 if LANG == 'en' else 34); F_TAG = font('bold', 34 if LANG == 'en' else 34)
F_TICK = font('bold', 30); F_CHECK = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 30) if os.path.exists('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf') else F_CAP
F_SIDE = font('bold', 40 if LANG == 'en' else 42); F_OPT = font('bold', 30); F_LET = latin('display', 44); F_LET2 = latin('display', 38)
F_BUB = font('bold', 40 if LANG == 'en' else 42); F_TITLE = latin('display', 230); F_SUB = font('bold', 46); F_PILL = font('bold', 36); F_BIG = font('display', 84 if LANG == 'en' else 80)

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
            k = ease((t - e[1]) / 1.6); c = sp(1880, 1434); r1, r2 = 1560 * s, 1180 * s
            for j in range(4):
                a0 = math.radians(90 + j * 90 + 24); a1 = a0 + math.radians(42) * k
                pts = [(c[0] + r1 * math.cos(a0 + (a1 - a0) * q / 20), c[1] + r2 * math.sin(a0 + (a1 - a0) * q / 20)) for q in range(21)]
                d.line(pts, fill=GOLD + (255,), width=10)
                if k > 0.9:
                    ex, ey = pts[-1]; dx_, dy_ = pts[-1][0] - pts[-3][0], pts[-1][1] - pts[-3][1]; L = math.hypot(dx_, dy_) or 1; ux, uy = dx_ / L, dy_ / L
                    d.polygon([(ex + ux * 26, ey + uy * 26), (ex - uy * 18, ey + ux * 18), (ex + uy * 18, ey - ux * 18)], fill=GOLD + (255,))
            for seat in ['you', 'left', 'top', 'right']:
                p = sp(*mat_point(seat, 904, -70)); tag(over, p[0], p[1], SEAT_NAME[seat], NAVY)
        elif kind == 'first' and t >= e[2]:
            p = sp(*mat_point('you', 904, 600)); tag(over, p[0], p[1] + 10, '1 · ' + T['first'], GOLD)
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
        bx0 = max(30, min(W - 30 - bw, p[0] - bw / 2))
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
        d.ellipse((W - 60 - tw + 10, y + 10, W - 60 - tw + 50, y + 50), fill=CREAM); d.text((W - 60 - tw + 30, y + 31), '✓' if LANG == 'en' else '✓', font=F_CHECK, fill=(0, 120, 90), anchor='mm')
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
    k = ease(t / 0.8); target_h = 700 if card.width > card.height else 820
    if card.width < card.height: target_h = 820
    s = target_h / card.height; cw, chh = int(card.width * s * (0.92 + 0.08 * k)), int(card.height * s * (0.92 + 0.08 * k))
    c = card.resize((cw, chh), Image.LANCZOS); x0, y0 = int(W / 2 - cw / 2), int(H / 2 - chh / 2 - 70)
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
        d.text((W / 2, 330 - (1 - k) * 30), T['end1'], font=latin('display', 170) if LANG == 'en' else font('display', 150), fill=CREAM, anchor='mm')
        d.text((W / 2, 520), T['end2'], font=font('bold', 72), fill=GOLD, anchor='mm')
        d.text((W / 2, 630), T['end3'], font=F_SUB, fill=(214, 220, 232), anchor='mm')
        d.text((W / 2, 760), T['tag'], font=font('bold', 44), fill=CREAM, anchor='mm')
    return img

def render_scene(i, t):
    sc_ = SC[i]
    if sc_.kind == 'title': return title_frame(t)
    if sc_.kind == 'end': return title_frame(t, end=True)
    if sc_.kind == 'render': img = ken_burns(REN[sc_.kw['render']], sc_.kw['kb'][0], sc_.kw['kb'][1], t / sc_.dur)
    elif sc_.kind == 'card': img = card_frame(sc_, t)
    elif sc_.kind == 'cards': img = cards_frame(sc_, t)
    else: img = world_frame(sc_, t)
    img = img.convert('RGBA')
    badge(img, sc_.chapter)
    if sc_.cap: caption(img, sc_.cap, top=sc_.kw.get('top', False), side=sc_.kw.get('side', False))
    INSET['on'] = False
    return img.convert('RGB')

# ------------------------------------------------------------------ sound
def music(path, seconds, events):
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
    st = np.stack([out, out * 0.97], axis=1)
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((st * 32767).astype(np.int16).tobytes())

def ts(sec, sep=','):
    ms = int(round(sec * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return '%02d:%02d:%02d%s%03d' % (h, m, s, sep, ms)

def subtitles():
    srt, vtt, k = [], ['WEBVTT', ''], 1
    for i, sc_ in enumerate(SC):
        if sc_.kind == 'title': text = 'Scamboo! ' + (tr('How to play the board game. ', '桌游玩法。')) + T['tag']
        elif sc_.kind == 'end': text = T['end1'] + ' ' + T['end2'] + (', ' if LANG == 'en' else '，') + T['end3']
        else: text = sc_.cap
        a, b = starts[i] + 0.2, starts[i] + sc_.dur - FADE
        srt += [str(k), ts(a) + ' --> ' + ts(b), text, '']; vtt += [ts(a, '.') + ' --> ' + ts(b, '.'), text, '']; k += 1
    base = os.path.join(OUT, 'scamboo-onboarding-' + LANG)
    open(base + '.srt', 'w').write('\n'.join(srt)); open(base + '.vtt', 'w').write('\n'.join(vtt))

def main():
    only = os.environ.get('ONLY')   # ONLY=12:3.5 writes one still (scene 12 at 3.5 s) for checking
    if only:
        i, tt = only.split(':'); render_scene(int(i), float(tt)).save(os.path.join(OUT, 'still-%s-%s.png' % (i, tt))); return
    events = [starts[i] + e for i, sc_ in enumerate(SC) for e in sc_.events if e < sc_.dur]
    wav = os.path.join(OUT, 'music.wav'); music(wav, TOTAL, events)
    mp4 = os.path.join(OUT, 'scamboo-onboarding-' + LANG + '.mp4')
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '%dx%d' % (W, H), '-r', str(FPS), '-i', '-',
                           '-i', wav, '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k',
                           '-shortest', '-movflags', '+faststart', mp4], stdin=subprocess.PIPE)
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
    subtitles()
    json.dump([{'chapter': sc_.chapter, 'text': sc_.cap} for sc_ in SC if sc_.cap], open(os.path.join(OUT, 'script.json'), 'w'), ensure_ascii=False, indent=1)
    print('done', mp4, '%.1f s' % TOTAL)

if __name__ == '__main__':
    main()
