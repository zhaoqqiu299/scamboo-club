"""Repaint the printed cards' lower part in the working document's new layout, with the 3D-printed chips.

Victim cards: "VULNERABLE TO · ONE CHIP EACH", one chip per chip needed (no ×2), the tactic's name under its chips,
no Say line. Defense cards with a known list (Verify Identity, Fact Check): "BLOCKS ONE OF" and three chips; the
others: "BLOCKS" and their one tactic; no Say line. Scammer Cards: the two chips under SIGNATURE TACTICS. The chips
drawn on the cards are the 3D-printed chips' own drawings (assets/img/chips/*.svg, made into PNGs by chip-png.js).

  node tools/chip-png.js assets/img/chips <chip-icons>
  python3 tools/cards.py <cards cropped from the card PDFs> <chip-icons> <folder with inter-700.ttf> <cards-out>
"""
import os, shutil, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

SRC, ICONS, FONTS, OUT = sys.argv[1:5]
os.makedirs(OUT, exist_ok=True)
for f in os.listdir(SRC): shutil.copy(os.path.join(SRC, f), os.path.join(OUT, f))
F7 = lambda s: ImageFont.truetype(os.path.join(FONTS, 'inter-700.ttf'), s)

NAMES = {'authority': 'Authority', 'falseIdentity': 'False Identity', 'fear': 'Fear', 'flattery': 'Flattery', 'moneyReward': 'Money Reward',
         'reciprocity': 'Reciprocity', 'scarcity': 'Scarcity', 'secrecy': 'Secrecy', 'socialProof': 'Social Proof', 'urgency': 'Urgency'}
VICTIMS = {
 'slow-snail': {'urgency': 1}, 'brainless-buffalo': {'authority': 2, 'socialProof': 2, 'falseIdentity': 1}, 'rancid-raccoon': {'secrecy': 1, 'fear': 2},
 'maniac-meerkat': {'scarcity': 1, 'flattery': 1}, 'lonely-lizard': {'flattery': 1, 'falseIdentity': 1}, 'paranoid-pigeon': {'fear': 1},
 'amiable-alpaca': {'falseIdentity': 1}, 'lush-llama': {'socialProof': 1, 'flattery': 1}, 'curious-capybara': {'falseIdentity': 1, 'urgency': 1, 'authority': 1, 'secrecy': 1},
 'generous-giraffe': {'reciprocity': 3, 'moneyReward': 1, 'fear': 1}, 'builder-beaver': {'moneyReward': 2, 'urgency': 1},
 'reckless-rhino': {'scarcity': 2, 'urgency': 1, 'socialProof': 1, 'moneyReward': 1}, 'overthinking-otter': {'scarcity': 1}, 'diligent-duck': {'authority': 1},
 'friendly-frog': {'falseIdentity': 1, 'flattery': 1, 'reciprocity': 1, 'secrecy': 1},
 'nerdy-narwhal': {'authority': 2}, 'snoopy-shark': {'secrecy': 2, 'scarcity': 1}, 'obnoxious-owl': {'flattery': 1},
}
DEFENSES = {'verify-identity': ['falseIdentity', 'authority', 'flattery'], 'fact-check': ['socialProof', 'authority', 'scarcity']}

def icon(t, d):
    im = Image.open(os.path.join(ICONS, t + '.png')).convert('RGBA'); im = im.crop(im.getbbox())   # the chip, edge to edge
    return im.resize((d, d), Image.LANCZOS)

def put_chip(card, t, cx, cy, d):
    ic = icon(t, d); a = ic.split()[3]
    sh = Image.new('L', (d + 40, d + 40), 0); sh.paste(a.point(lambda v: int(v * 0.35)), (20, 20)); sh = sh.filter(ImageFilter.GaussianBlur(5))
    card.paste((60, 50, 30), (int(cx - d / 2 - 20 + 1), int(cy - d / 2 - 20 + 5)), sh)
    card.alpha_composite(ic, (int(cx - d / 2), int(cy - d / 2)))

def spaced(d, xy, text, f, fill, track, anchor_mid=False):
    widths = [d.textlength(ch, font=f) for ch in text]; total = sum(widths) + track * (len(text) - 1)
    x, y = xy
    if anchor_mid: x -= total / 2
    for ch, w in zip(text, widths): d.text((x, y), ch, font=f, fill=fill, anchor='lm'); x += w + track
    return total

def clear(card, y0, bg):
    """Paint the card's own colour over everything from y0 down (the rounded corners keep their shape)."""
    r, g, b, a = card.split(); box = (0, y0, card.width, card.height)
    for ch, v in zip((r, g, b), bg): ch.paste(v, box)
    return Image.merge('RGBA', (r, g, b, a))

def victim(vid, needs):
    p = os.path.join(SRC, vid + '.png')
    if not os.path.exists(p): return
    card = Image.open(p).convert('RGBA'); bg = card.getpixel((500, 450))[:3]
    card = clear(card, 405, bg); d = ImageDraw.Draw(card)
    spaced(d, (29, 462), 'VULNERABLE TO · ONE CHIP EACH', F7(25), (107, 83, 32), 3.2)
    D, STEP, GAP, fN = 106, 112, 46, F7(30)
    groups = []
    for t, n in needs.items():
        cw = D + STEP * (n - 1); nw = d.textlength(NAMES[t], font=fN); groups.append((t, n, cw, max(cw, nw)))
    total = sum(g[3] for g in groups) + GAP * (len(groups) - 1)
    if total > card.width - 60:   # too many: shrink to fit
        k = (card.width - 60) / total; D, STEP, GAP = int(D * k), int(STEP * k), int(GAP * k); fN = F7(int(30 * k))
        groups = [(t, n, D + STEP * (n - 1), max(D + STEP * (n - 1), d.textlength(NAMES[t], font=fN))) for t, n, _, _ in groups]
        total = sum(g[3] for g in groups) + GAP * (len(groups) - 1)
    x = card.width / 2 - total / 2
    for t, n, cw, gw in groups:
        cx0 = x + gw / 2 - cw / 2 + D / 2
        for k in range(n): put_chip(card, t, cx0 + k * STEP, 560, D)
        d = ImageDraw.Draw(card); d.text((x + gw / 2, 650), NAMES[t], font=fN, fill=(30, 42, 51), anchor='mm')
        x += gw + GAP
    card.save(os.path.join(OUT, vid + '.png'))

def defense(did, tactics):
    card = Image.open(os.path.join(SRC, did + '.png')).convert('RGBA'); bg = card.getpixel((100, 760))[:3]
    card = clear(card, 680, bg); d = ImageDraw.Draw(card)
    spaced(d, (card.width / 2, 790), 'BLOCKS ONE OF', F7(27), (47, 84, 66), 3.6, anchor_mid=True)
    D = 120; fN = F7(27)
    for i, t in enumerate(tactics):
        cx = card.width * (0.185, 0.5, 0.815)[i]
        put_chip(card, t, cx, 893, D)
        d = ImageDraw.Draw(card); d.text((cx, 985), NAMES[t], font=fN, fill=(29, 41, 50), anchor='mm')
    card.save(os.path.join(OUT, did + '.png'))

# Defense Cards whose three tactics the working document doesn't list yet: the one tactic they block, as a 3D chip, no Say line.
DEFENSES1 = {'slow-down': 'urgency', 'ask-a-friend': 'reciprocity', 'report-block': 'flattery', 'change-password': 'secrecy', 'two-factor': 'authority',
             'block-card': 'moneyReward', 'refuse-otp': 'fear', 'fraud-alert': 'scarcity'}

def defense1(did, t):
    card = Image.open(os.path.join(SRC, did + '.png')).convert('RGBA'); bg = card.getpixel((100, 760))[:3]
    card = clear(card, 680, bg); d = ImageDraw.Draw(card)
    spaced(d, (card.width / 2, 790), 'BLOCKS', F7(27), (47, 84, 66), 3.6, anchor_mid=True)
    put_chip(card, t, card.width / 2, 893, 120)
    d = ImageDraw.Draw(card); d.text((card.width / 2, 985), NAMES[t], font=F7(27), fill=(29, 41, 50), anchor='mm')
    card.save(os.path.join(OUT, did + '.png'))

SCAMMERS = {'yahooze': ['moneyReward', 'urgency'], 'scamboo': ['scarcity', 'socialProof'], 'sagi-sushi': ['falseIdentity', 'secrecy'],
            'officer-whang': ['authority', 'fear'], 'confidence-man': ['authority', 'reciprocity'], 'perfect-lover-alex': ['falseIdentity', 'flattery']}

def scammer(sid, tactics):
    """Scammer Cards keep their layout; only the two chips drawn under SIGNATURE TACTICS become the 3D-printed chips."""
    card = Image.open(os.path.join(SRC, sid + '.png')).convert('RGBA'); bg = card.getpixel((40, card.height - 60))[:3]
    card = clear(card, 580, bg); d = ImageDraw.Draw(card); fN = F7(30)
    for i, t in enumerate(tactics):
        cx = card.width / 2 + (i - 0.5) * 250
        put_chip(card, t, cx, 662, 142)
        d = ImageDraw.Draw(card); d.text((cx, 768), NAMES[t], font=fN, fill=(245, 239, 230), anchor='mm')
    card.save(os.path.join(OUT, sid + '.png'))

for v, n in VICTIMS.items(): victim(v, n)
for k, ts in SCAMMERS.items(): scammer(k, ts)
for k, ts in DEFENSES.items(): defense(k, ts)
for k, t in DEFENSES1.items(): defense1(k, t)
print('ok', len(os.listdir(OUT)))
