"""Repaint the Urgency, Fear, Flattery and Social Proof chips in the team's 3D renders in the printed chips' colours.

The renders were made with the chips' first colours. The printed chips (Scamboo_chip_colours.pdf) kept six of them
and changed four: Fear #D55E00 -> #C12E1F, Flattery #CC79A7 -> #F7E6DE (no pink filament), Social Proof
#56B4E9 -> #0072B2 (Authority's blue, with a black rim instead of white), and Urgency #E69F00 -> #E17300 (the printed
chip is a deeper orange than the file's code; #E17300 is the photo of it, white-balanced on the Scarcity chip).

The renders are lit and tone-mapped, so a chip's colour shows up changed (Authority's #0072B2 looks #5591B8 on its
top). How a new colour would look is read off the ten chips of the all-chips render, whose colours are known: Social
Proof now uses Authority's very filament, so it takes Authority's look; Urgency, Fear and Flattery are interpolated
channel by channel between the chips nearest in colour. A pixel on one of the four chips keeps its own shading s (its brightness
against the chip's old lit top) and becomes s * the new look. Which pixels: those whose colour is closer to that chip's
old look than any other chip's or a grey's, and their edges. There each pixel is split into the old colour (shaded)
plus a grey (the white letters, black rim, shadows), and only the coloured part is swapped, so the edges blend.

  python3 tools/recolour-renders.py <in image> <out image> [--board]

--board: the picture shows the assembled board, whose navy and blue parts must not be taken for chips.
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

OLD = {'urgency': '#E69F00', 'scarcity': '#F2F2EE', 'fear': '#D55E00', 'authority': '#0072B2', 'secrecy': '#2E2E34',
       'flattery': '#CC79A7', 'reciprocity': '#009E73', 'socialProof': '#56B4E9', 'falseIdentity': '#8E8E93', 'moneyReward': '#F0E442'}
NEW = {'urgency': '#E17300', 'fear': '#C12E1F', 'flattery': '#F7E6DE', 'socialProof': '#0072B2'}   # Social Proof = Authority's blue
# The lit top of each chip in 06_chips_all_ten.png (median colour).
SEEN = {'urgency': '#D1A467', 'scarcity': '#CDCCC9', 'fear': '#D27D51', 'authority': '#5591B8', 'secrecy': '#555457',
        'flattery': '#C39AAD', 'reciprocity': '#62AA8B', 'socialProof': '#90B6CB', 'falseIdentity': '#A2A2A2', 'moneyReward': '#CFC48B'}

# The same chips' sides, which the light hits differently (06 and the close-up 07), so their edges are found too.
SIDE = {'urgency': ['#C49042', '#9C7239'], 'fear': ['#C66A35'], 'flattery': ['#B7879E', '#8A5E73'], 'socialProof': ['#80ABC1', '#6EA0BD']}
# Colours of the board itself in 01_A2_assembled.png, so they are never taken for a chip: the Defense discard card,
# the frame and the Defense deck.
BOARD = {'navy': '#596B87', 'frame': '#6B93CC', 'deck': '#5982C4'}

def hexrgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
def lin(c): c = np.asarray(c, float); return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def srgb(c): c = np.clip(c, 0, 1); return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)

def look(c):
    """How a chip of colour c looks lit from above in these renders (sRGB 0..1)."""
    for t, o in OLD.items():
        if o == c and t in SEEN: return hexrgb(SEEN[t])
    x = np.array([hexrgb(OLD[t]) for t in SEEN]); y = np.array([hexrgb(SEEN[t]) for t in SEEN]); out = []
    for ch in range(3):
        xs, ys = {}, {}
        for xv, yv in zip(x[:, ch], y[:, ch]): xs.setdefault(round(xv, 4), []).append(yv)
        k = sorted(xs); out.append(np.interp(hexrgb(c)[ch], k, [np.mean(xs[v]) for v in k]))
    return np.array(out)

def chroma(v):
    """Colour direction, independent of brightness."""
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-4)

def split(px, O):
    """Each pixel as s * O (the chip's colour, shaded) + g * grey (white letters, black rim, shadow, table), s, g >= 0.
    Returns s and how badly that fits, relative to the pixel."""
    one = np.ones(3); A = np.array([[O @ O, O @ one], [O @ one, 3.0]]); rhs = np.stack([px @ O, px.sum(-1)], -1)
    sg = rhs @ np.linalg.inv(A).T; s, g = sg[..., 0], sg[..., 1]
    s1 = np.clip((px @ O) / (O @ O), 0, None); g1 = np.clip(px.mean(-1), 0, None)     # if one of them went negative
    s = np.where(g < 0, s1, np.where(s < 0, 0, s)); g = np.where(g < 0, 0, np.where(sg[..., 0] < 0, g1, g))
    fit = s[..., None] * O + g[..., None] * one
    return s, np.linalg.norm(px - fit, axis=-1) / (np.linalg.norm(px, axis=-1) + 0.02)

def recolour(img, board=False):
    px = lin(np.asarray(img.convert('RGB'), float) / 255)
    d = chroma(px)
    refs = {t: lin(hexrgb(SEEN[t])) for t in SEEN}                       # each chip's old look
    refs.update(grey=np.ones(3))                                        # rims, letters, table, board: neutral
    if board:
        for k, h in BOARD.items(): refs[k] = lin(hexrgb(h))             # the board's own blues, which are not chips
    names = list(refs); dist = np.stack([np.linalg.norm(d - chroma(refs[t]), axis=-1) for t in names], -1)
    order = np.argsort(dist, -1); first, second = order[..., 0], order[..., 1]
    d1 = np.take_along_axis(dist, first[..., None], -1)[..., 0]; d2 = np.take_along_axis(dist, second[..., None], -1)[..., 0]
    grow = max(2, round(px.shape[1] / 400))                             # anti-aliased edges, in pixels
    out = px.copy(); changed = {}
    for t, c in NEW.items():
        # where the chip is: pixels clearly of its colour, without specks
        core = ndimage.binary_opening((first == names.index(t)) & (d2 - d1 > 0.02) & (px.mean(-1) > 0.01), iterations=2)
        lab, n = ndimage.label(core); size = ndimage.sum(core, lab, range(1, n + 1))
        core = np.isin(lab, 1 + np.where(size > 150)[0])
        # each pixel as the chip's top or side colour (whichever fits) plus a grey
        top = refs[t]; looks = [top] + [lin(hexrgb(h)) for h in SIDE[t]]
        fits = [split(px, O) for O in looks]
        k = np.argmin(np.stack([f[1] + (0.04 if j else 0) for j, f in enumerate(fits)]), 0)   # the top unless a side fits clearly better
        sh = np.choose(k, [f[0] for f in fits]); bad = np.choose(k, [f[1] for f in fits])
        Os = np.stack(looks)[k]                                          # the new colour under the same light, only darker:
        Ns = lin(look(c))[None, None] * (Os.sum(-1) / top.sum())[..., None]   # the old colour's tint is not carried over
        part = sh * np.linalg.norm(Os, axis=-1); share = part / (part + np.linalg.norm(px, axis=-1) + 1e-4) * 2
        # the whole chip: pixels that fit and are mostly chip-coloured, joined to the core, plus their edges
        ok = (bad < 0.1) & (share > 0.5)
        lab, n = ndimage.label(ok | core); hit = np.unique(lab[core]); hit = hit[hit > 0]
        near = ndimage.binary_dilation(np.isin(lab, hit), iterations=grow)
        w = near * np.clip((0.14 - bad) / 0.06, 0, 1)
        out = out + (w * sh)[..., None] * (Ns - Os)
        changed[t] = int((w * (share > 0.5) > 0.5).sum())
    return Image.fromarray((srgb(out) * 255).round().astype(np.uint8), 'RGB'), changed

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if a != '--board']; src, dst = args[:2]
    res, changed = recolour(Image.open(src), board='--board' in sys.argv)
    if dst.lower().endswith('.webp'): res.save(dst, quality=90, method=6)
    elif dst.lower().endswith(('.jpg', '.jpeg')): res.save(dst, quality=92)
    else: res.save(dst)
    print(dst, 'pixels repainted:', changed)
